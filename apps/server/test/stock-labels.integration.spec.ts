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

integration('HTTP + PostgreSQL: geração de etiquetas', () => {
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

  it('previews and generates the portioning label with the portioning validity', async () => {
    const lotId = await createLot({
      validityAfterPortioningDays: 90,
      validityAfterOpeningDays: 3,
    });
    const portionId = await createPortion(lotId);

    const preview = await request(portionLabelPath(portionId), employeeToken);
    expect(preview.status).toBe(200);
    expect(preview.body).toMatchObject({
      id: null,
      status: 'PENDING',
      source: 'PORTIONING',
      portionId,
      lotExitId: null,
      product: { id: productId, name: 'Filé de frango' },
      lot: { id: lotId },
      quantity: 3,
      originalExpirationDate: shiftDate(5),
      validityDays: 90,
      newExpirationDate: shiftDate(90),
      openingValidityDays: 3,
      copies: null,
      responsible: { id: employeeId, fullName: 'Jane Doe' },
    });

    const created = await request(
      portionLabelPath(portionId),
      employeeToken,
      'POST',
      { copies: 2 },
    );
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      status: 'GENERATED',
      copies: 2,
      newExpirationDate: shiftDate(90),
    });
    expect(created.body.id).toEqual(expect.any(String));

    const again = await request(portionLabelPath(portionId), employeeToken);
    expect(again.body).toMatchObject({ id: created.body.id, copies: 2 });
  });

  it('generates the opening label of a lot exit, even past the original expiration', async () => {
    const lotId = await createLot({ validityAfterOpeningDays: 7 });
    const lotExitId = await createLotExit(lotId, 2.5);

    const created = await request(
      lotExitLabelPath(lotExitId),
      employeeToken,
      'POST',
      { copies: 1 },
    );
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      source: 'OPENING',
      lotExitId,
      portionId: null,
      quantity: 2.5,
      originalExpirationDate: shiftDate(5),
      validityDays: 7,
      newExpirationDate: shiftDate(7),
      openingValidityDays: null,
    });
  });

  it('keeps only the package validity when the lot has no days for the operation', async () => {
    const lotId = await createLot({ validityAfterPortioningDays: 30 });
    const lotExitId = await createLotExit(lotId);

    const preview = await request(lotExitLabelPath(lotExitId), employeeToken);
    expect(preview.status).toBe(200);
    expect(preview.body).toMatchObject({
      originalExpirationDate: shiftDate(5),
      validityDays: null,
      newExpirationDate: null,
    });

    const created = await request(
      lotExitLabelPath(lotExitId),
      employeeToken,
      'POST',
      { copies: 1 },
    );
    expect(created.status).toBe(201);
    expect(created.body.newExpirationDate).toBeNull();
  });

  it('allows a single label per operation, even under concurrency', async () => {
    const lotId = await createLot({ validityAfterPortioningDays: 2 });
    const portionId = await createPortion(lotId);

    const results = await Promise.all(
      Array.from({ length: 4 }, () =>
        request(portionLabelPath(portionId), employeeToken, 'POST', {
          copies: 1,
        }),
      ),
    );

    expect(results.map((result) => result.status).sort()).toEqual([
      201, 409, 409, 409,
    ]);
    expect(await prisma.stockLabel.count({ where: { portionId } })).toBe(1);
  });

  it('drops a portion that left the stock without a label', async () => {
    const lotId = await createLot({ validityAfterPortioningDays: 2 });
    const portionId = await createPortion(lotId);
    const exit = await request(
      `/companies/${companyId}/stock/portions/${portionId}/exit`,
      employeeToken,
      'POST',
    );
    expect(exit.status).toBe(200);

    expect(
      (await request(portionLabelPath(portionId), employeeToken)).status,
    ).toBe(404);
    expect(
      (
        await request(portionLabelPath(portionId), employeeToken, 'POST', {
          copies: 1,
        })
      ).status,
    ).toBe(409);
  });

  it('keeps showing a generated label after its portion leaves the stock', async () => {
    const lotId = await createLot({ validityAfterPortioningDays: 2 });
    const portionId = await createPortion(lotId);
    await request(portionLabelPath(portionId), employeeToken, 'POST', {
      copies: 1,
    });
    await request(
      `/companies/${companyId}/stock/portions/${portionId}/exit`,
      employeeToken,
      'POST',
    );

    const label = await request(portionLabelPath(portionId), employeeToken);
    expect(label.status).toBe(200);
    expect(label.body.status).toBe('GENERATED');
  });

  it('validates the copies', async () => {
    const lotId = await createLot({});
    const lotExitId = await createLotExit(lotId);

    for (const copies of [0, 51, 1.5]) {
      const response = await request(
        lotExitLabelPath(lotExitId),
        employeeToken,
        'POST',
        { copies },
      );
      expect(response.status).toBe(400);
    }
    expect(await prisma.stockLabel.count({ where: { lotExitId } })).toBe(0);
  });

  it('protects the company access', async () => {
    const lotId = await createLot({});
    const lotExitId = await createLotExit(lotId);
    const portionId = await createPortion(lotId);

    expect(
      (await request(lotExitLabelPath(lotExitId), otherEmployeeToken)).status,
    ).toBe(404);
    expect(
      (
        await request(
          lotExitLabelPath(lotExitId, otherCompanyId),
          otherEmployeeToken,
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await request(portionLabelPath(portionId), ownerToken, 'POST', {
          copies: 1,
        })
      ).status,
    ).toBe(403);
  });
});
