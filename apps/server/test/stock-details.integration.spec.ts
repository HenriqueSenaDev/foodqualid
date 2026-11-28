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

integration('HTTP + PostgreSQL: detalhes do estoque', () => {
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

  const lotPath = (lotId: string, company = companyId) =>
    `/companies/${company}/stock/lots/${lotId}`;
  const portionPath = (portionId: string, company = companyId) =>
    `/companies/${company}/stock/portions/${portionId}`;

  async function createPortion(lotId: string, quantity: number) {
    const response = await request(
      `${lotPath(lotId)}/portions`,
      employeeToken,
      'POST',
      { quantity },
    );
    expect(response.status).toBe(201);
    return response.body.id as string;
  }

  async function createLot(quantity: number, expirationDays: number) {
    const response = await request(
      `/companies/${companyId}/stock/lots`,
      employeeToken,
      'POST',
      {
        productId,
        quantity,
        originalExpirationDate: shiftDate(expirationDays),
      },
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
    const employee = await user(UserRole.EMPLOYEE, 'ana', { companyId });
    const otherEmployee = await user(UserRole.EMPLOYEE, 'bruno', {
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

  it('shows the lot details with the current balance and validity settings', async () => {
    const lotId = await createLot(12, 7);
    await createPortion(lotId, 3);

    const response = await request(lotPath(lotId), employeeToken);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: lotId,
      companyId,
      product: { id: productId, name: 'Filé de frango', group: 'MEAT', unitOfMeasure: 'kg' },
      originalQuantity: 12,
      availableQuantity: 9,
      originalExpirationDate: shiftDate(7),
      validityAfterPortioningDays: null,
      validityAfterOpeningDays: null,
    });
  });

  it('stops showing the lot once it has no balance', async () => {
    const lotId = await createLot(2, 7);
    const exit = await request(`${lotPath(lotId)}/exits`, employeeToken, 'POST', {
      quantity: 2,
    });
    expect(exit.status).toBe(201);

    const response = await request(lotPath(lotId), employeeToken);
    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Lote não encontrado');
  });

  it('shows the portion details and stops after its exit', async () => {
    const lotId = await createLot(10, 5);
    const portionId = await createPortion(lotId, 2.5);

    const response = await request(portionPath(portionId), employeeToken);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: portionId,
      product: { id: productId, name: 'Filé de frango' },
      lot: { id: lotId, originalExpirationDate: shiftDate(5) },
      originalQuantity: 2.5,
      availableQuantity: 2.5,
      status: 'AVAILABLE',
    });

    const exit = await request(`${portionPath(portionId)}/exit`, employeeToken, 'POST');
    expect(exit.status).toBe(200);

    const after = await request(portionPath(portionId), employeeToken);
    expect(after.status).toBe(404);
    expect(after.body.message).toBe('Porção não encontrada');
  });

  it('keeps the details restricted to employees of the company', async () => {
    const lotId = await createLot(5, 3);
    const portionId = await createPortion(lotId, 1);

    for (const path of [lotPath(lotId), portionPath(portionId)]) {
      expect((await request(path, otherEmployeeToken)).status).toBe(404);
      expect((await request(path, ownerToken)).status).toBe(403);
    }
    expect(
      (await request(lotPath(lotId, otherCompanyId), otherEmployeeToken)).status,
    ).toBe(404);
    expect(
      (await request(portionPath(portionId, otherCompanyId), otherEmployeeToken)).status,
    ).toBe(404);
  });
});
