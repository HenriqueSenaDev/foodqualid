import 'reflect-metadata';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaClient, ProductGroup, UserRole } from '@prisma/client';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { AppModule } from '../src/app.module';
import { JWTService } from '../src/common/auth/jwt.service';
import { todayInSaoPaulo } from '../src/domain/trainings/schedule';
import { StorageService } from '../src/shared/storage/storage.service';

const url = process.env.TEST_DATABASE_URL;
const integration = url ? describe : describe.skip;

function shiftDate(days: number): string {
  const [year, month, day] = todayInSaoPaulo().split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days))
    .toISOString()
    .slice(0, 10);
}

integration('HTTP + PostgreSQL: histórico e etiquetas pendentes', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  let address: string;
  let companyId: string;
  let otherCompanyId: string;
  let productId: string;
  let employeeId: string;
  let employeeToken: string;
  let otherEmployeeToken: string;
  let ownerToken: string;
  const runId = randomUUID();

  async function request(
    path: string,
    token: string,
    method = 'GET',
    json?: unknown,
  ) {
    const response = await fetch(`${address}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: json !== undefined ? JSON.stringify(json) : undefined,
    });
    return { status: response.status, body: await response.json() };
  }

  const pendingPath = (query = '', company = companyId) =>
    `/companies/${company}/stock/pending-labels${query}`;
  const historyPath = (query = '', company = companyId) =>
    `/companies/${company}/stock/labels${query}`;
  const portionLabelPath = (portionId: string, company = companyId) =>
    `/companies/${company}/stock/portions/${portionId}/label`;
  const lotExitLabelPath = (lotExitId: string, company = companyId) =>
    `/companies/${company}/stock/lot-exits/${lotExitId}/label`;

  async function createLot(validity: {
    validityAfterPortioningDays?: number;
    validityAfterOpeningDays?: number;
  }) {
    const response = await request(
      `/companies/${companyId}/stock/lots`,
      employeeToken,
      'POST',
      {
        productId,
        quantity: 10,
        originalExpirationDate: shiftDate(5),
        ...validity,
      },
    );
    expect(response.status).toBe(201);
    return response.body.id as string;
  }

  async function createPortion(lotId: string, quantity = 3) {
    const response = await request(
      `/companies/${companyId}/stock/lots/${lotId}/portions`,
      employeeToken,
      'POST',
      { quantity },
    );
    expect(response.status).toBe(201);
    return response.body.id as string;
  }

  async function createLotExit(lotId: string, quantity = 2) {
    const response = await request(
      `/companies/${companyId}/stock/lots/${lotId}/exits`,
      employeeToken,
      'POST',
      { quantity },
    );
    expect(response.status).toBe(201);
    return response.body.id as string;
  }

  beforeAll(async () => {
    const target = new URL(url!);
    if (
      !['localhost', '127.0.0.1'].includes(target.hostname) ||
      !target.pathname.endsWith('_test')
    ) {
      throw new Error(
        'TEST_DATABASE_URL deve apontar para um banco local com nome terminado em _test',
      );
    }
    process.env.DATABASE_URL = url;
    process.env.JWT_SECRET = 'local-integration-access-secret';
    process.env.JWT_REFRESH_SECRET = 'local-integration-refresh-secret';
    execFileSync(
      process.execPath,
      [
        require.resolve('prisma/build/index.js'),
        'migrate',
        'deploy',
        '--schema',
        resolve('prisma', 'schema.prisma'),
      ],
      { env: { ...process.env, DATABASE_URL: url }, stdio: 'pipe' },
    );
    prisma = new PrismaClient({ datasourceUrl: url });

    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(StorageService)
      .useValue({})
      .compile();
    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.listen(0, '127.0.0.1');
    address = await app.getUrl();

    const user = (role: UserRole, prefix: string, extra: object = {}) =>
      prisma.user.create({
        data: {
          fullName: prefix,
          email: `${prefix}-${runId}@test.invalid`,
          password: 'not-used',
          role,
          ...extra,
        },
      });
    const consultant = await user(UserRole.CONSULTANT, 'consultant');
    const owner = await user(UserRole.OWNER, 'owner');
    const otherOwner = await user(UserRole.OWNER, 'other-owner');
    const company = await prisma.company.create({
      data: {
        name: 'Cozinha Central',
        cnpj: `${Date.now()}`.slice(-14).padStart(14, '3'),
        consultantId: consultant.id,
        ownerId: owner.id,
      },
    });
    const otherCompany = await prisma.company.create({
      data: {
        name: 'Outra Cozinha',
        cnpj: `${Date.now() + 1}`.slice(-14).padStart(14, '4'),
        consultantId: consultant.id,
        ownerId: otherOwner.id,
      },
    });
    companyId = company.id;
    otherCompanyId = otherCompany.id;
    const employee = await user(UserRole.EMPLOYEE, 'Jane Doe', { companyId });
    const otherEmployee = await user(UserRole.EMPLOYEE, 'Bruno', {
      companyId: otherCompanyId,
    });
    employeeId = employee.id;
    productId = (
      await prisma.product.create({
        data: {
          name: 'Filé de frango',
          group: ProductGroup.MEAT,
          unitOfMeasure: 'kg',
          companyId,
        },
      })
    ).id;

    const jwt = app.get(JWTService);
    const token = (person: { id: string; email: string; role: UserRole }) =>
      jwt.signAccessToken({
        sub: person.id,
        email: person.email,
        role: person.role,
      });
    employeeToken = token(employee);
    otherEmployeeToken = token(otherEmployee);
    ownerToken = token(owner);
  }, 60000);

  afterAll(async () => {
    await app?.close();
    await prisma?.$disconnect();
  });

  it('lists portions and openings without label as pending, newest first, and moves them to the history once generated', async () => {
    const lotId = await createLot({
      validityAfterPortioningDays: 30,
      validityAfterOpeningDays: 3,
    });
    const firstPortion = await createPortion(lotId, 1);
    const lotExitId = await createLotExit(lotId, 2);
    const secondPortion = await createPortion(lotId, 1.5);

    const pending = await request(pendingPath(), employeeToken);
    expect(pending.status).toBe(200);
    expect(pending.body).toMatchObject({
      page: 1,
      pageSize: 20,
      hasMore: false,
    });
    expect(
      pending.body.items.map(
        (item: { portionId: string | null; lotExitId: string | null }) =>
          item.portionId ?? item.lotExitId,
      ),
    ).toEqual([secondPortion, lotExitId, firstPortion]);
    expect(pending.body.items[1]).toMatchObject({
      status: 'PENDING',
      source: 'OPENING',
      quantity: 2,
      newExpirationDate: shiftDate(3),
    });

    const generated = await request(
      portionLabelPath(firstPortion),
      employeeToken,
      'POST',
      { copies: 2 },
    );
    expect(generated.status).toBe(201);

    const afterPending = await request(pendingPath(), employeeToken);
    expect(
      afterPending.body.items.map(
        (item: { portionId: string | null; lotExitId: string | null }) =>
          item.portionId ?? item.lotExitId,
      ),
    ).toEqual([secondPortion, lotExitId]);

    const history = await request(historyPath(), employeeToken);
    expect(history.status).toBe(200);
    expect(history.body.items).toHaveLength(1);
    expect(history.body.items[0]).toMatchObject({
      id: generated.body.id,
      status: 'GENERATED',
      portionId: firstPortion,
      copies: 2,
    });

    const portion = await request(
      `/companies/${companyId}/stock/portions/${firstPortion}`,
      employeeToken,
    );
    expect(portion.body.labelId).toBe(generated.body.id);
    const pendingPortion = await request(
      `/companies/${companyId}/stock/portions/${secondPortion}`,
      employeeToken,
    );
    expect(pendingPortion.body.labelId).toBeNull();
  });

  it('drops an exited portion from the pending list', async () => {
    const lotId = await createLot({ validityAfterPortioningDays: 30 });
    const portionId = await createPortion(lotId);
    await request(
      `/companies/${companyId}/stock/portions/${portionId}/exit`,
      employeeToken,
      'POST',
    );

    const pending = await request(pendingPath('?pageSize=50'), employeeToken);
    expect(
      pending.body.items.some(
        (item: { portionId: string | null }) => item.portionId === portionId,
      ),
    ).toBe(false);
  });

  it('paginates the history newest first', async () => {
    const lotId = await createLot({ validityAfterOpeningDays: 3 });
    const ids: string[] = [];
    for (let index = 0; index < 3; index += 1) {
      const lotExitId = await createLotExit(lotId, 1);
      const label = await request(
        lotExitLabelPath(lotExitId),
        employeeToken,
        'POST',
        { copies: 1 },
      );
      ids.push(label.body.id);
    }
    const before = await request(historyPath('?pageSize=50'), employeeToken);
    const newest = before.body.items
      .slice(0, 3)
      .map((item: { id: string }) => item.id);
    expect(newest).toEqual([...ids].reverse());

    const first = await request(historyPath('?pageSize=2'), employeeToken);
    expect(first.body).toMatchObject({ page: 1, pageSize: 2, hasMore: true });
    expect(first.body.items.map((item: { id: string }) => item.id)).toEqual(
      newest.slice(0, 2),
    );
    const second = await request(
      historyPath('?page=2&pageSize=2'),
      employeeToken,
    );
    expect(second.body.items[0].id).toBe(newest[2]);

    const invalid = await request(historyPath('?pageSize=51'), employeeToken);
    expect(invalid.status).toBe(400);
    const invalidPage = await request(pendingPath('?page=0'), employeeToken);
    expect(invalidPage.status).toBe(400);
  });

  it('shows the details of a generated label', async () => {
    const lotId = await createLot({ validityAfterPortioningDays: 10 });
    const portionId = await createPortion(lotId);
    const generated = await request(
      portionLabelPath(portionId),
      employeeToken,
      'POST',
      { copies: 3 },
    );

    const details = await request(
      `/companies/${companyId}/stock/labels/${generated.body.id}`,
      employeeToken,
    );
    expect(details.status).toBe(200);
    expect(details.body).toMatchObject({
      id: generated.body.id,
      copies: 3,
      newExpirationDate: shiftDate(10),
      responsible: { id: employeeId, fullName: 'Jane Doe' },
    });
  });

  it('limits the lists and details to the employee company', async () => {
    const lotId = await createLot({ validityAfterPortioningDays: 10 });
    const portionId = await createPortion(lotId);
    const generated = await request(
      portionLabelPath(portionId),
      employeeToken,
      'POST',
      { copies: 1 },
    );

    expect((await request(pendingPath(), otherEmployeeToken)).status).toBe(404);
    expect((await request(historyPath(), otherEmployeeToken)).status).toBe(404);
    expect(
      (
        await request(
          `/companies/${otherCompanyId}/stock/labels/${generated.body.id}`,
          otherEmployeeToken,
        )
      ).status,
    ).toBe(404);
    const otherHistory = await request(
      historyPath('', otherCompanyId),
      otherEmployeeToken,
    );
    expect(otherHistory.body.items).toEqual([]);
    expect((await request(historyPath(), ownerToken)).status).toBe(403);
  });
});
