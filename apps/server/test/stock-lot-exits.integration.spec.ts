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

integration('HTTP + PostgreSQL: saída de lote', () => {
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

  const exitPath = (lotId: string, company = companyId) =>
    `/companies/${company}/stock/lots/${lotId}/exits`;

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

  async function lotBalance(lotId: string) {
    const lot = await prisma.stockLot.findUniqueOrThrow({
      where: { id: lotId },
    });
    return lot.availableQuantity.toNumber();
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

  it('registers several exits from one lot, reduces its balance and keeps each movement', async () => {
    const lotId = await createLot(12, 2);

    const first = await request(exitPath(lotId), employeeToken, 'POST', {
      quantity: 2,
    });
    expect(first.status).toBe(201);
    expect(first.body).toMatchObject({
      companyId,
      product: { id: productId, name: 'Filé de frango', unitOfMeasure: 'kg' },
      lot: { id: lotId, originalExpirationDate: shiftDate(2) },
      quantity: 2,
      remainingQuantity: 10,
      createdById: employeeId,
    });
    expect(Date.parse(first.body.exitedAt)).not.toBeNaN();

    const second = await request(exitPath(lotId), employeeToken, 'POST', {
      quantity: 3.25,
    });
    expect(second.status).toBe(201);
    expect(second.body.remainingQuantity).toBe(6.75);
    expect(await lotBalance(lotId)).toBe(6.75);

    const exits = await prisma.stockLotExit.findMany({
      where: { lotId },
      orderBy: { exitedAt: 'asc' },
    });
    expect(
      exits.map((exit) => [exit.quantity.toNumber(), exit.remainingQuantity.toNumber()]),
    ).toEqual([
      [2, 10],
      [3.25, 6.75],
    ]);
    expect(await prisma.stockPortion.count({ where: { lotId } })).toBe(0);
  });

  it('shares the balance with portioning', async () => {
    const lotId = await createLot(10, 4);

    const portion = await request(
      `/companies/${companyId}/stock/lots/${lotId}/portions`,
      employeeToken,
      'POST',
      { quantity: 4 },
    );
    expect(portion.status).toBe(201);

    const exit = await request(exitPath(lotId), employeeToken, 'POST', {
      quantity: 6.01,
    });
    expect(exit.status).toBe(409);

    const rest = await request(exitPath(lotId), employeeToken, 'POST', {
      quantity: 6,
    });
    expect(rest.status).toBe(201);
    expect(await lotBalance(lotId)).toBe(0);
  });

  it('blocks a quantity above the balance and keeps the lot untouched', async () => {
    const lotId = await createLot(4, 5);

    const response = await request(exitPath(lotId), employeeToken, 'POST', {
      quantity: 4.01,
    });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe(
      'A quantidade informada é maior que a disponível no lote',
    );
    expect(await lotBalance(lotId)).toBe(4);
    expect(await prisma.stockLotExit.count({ where: { lotId } })).toBe(0);
  });

  it('hides the lot once it reaches zero', async () => {
    const lotId = await createLot(1.5, 8);

    const response = await request(exitPath(lotId), employeeToken, 'POST', {
      quantity: 1.5,
    });
    expect(response.status).toBe(201);
    expect(await lotBalance(lotId)).toBe(0);

    const lots = await request(
      `/companies/${companyId}/stock/lots`,
      employeeToken,
    );
    expect(lots.body.map((lot: { id: string }) => lot.id)).not.toContain(
      lotId,
    );

    const again = await request(exitPath(lotId), employeeToken, 'POST', {
      quantity: 0.5,
    });
    expect(again.status).toBe(409);
  });

  it('never lets concurrent exits push the lot below zero', async () => {
    const lotId = await createLot(10, 12);

    const responses = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(exitPath(lotId), employeeToken, 'POST', { quantity: 3 }),
      ),
    );

    expect(responses.filter((response) => response.status === 201)).toHaveLength(3);
    expect(responses.filter((response) => response.status === 409)).toHaveLength(2);
    expect(await lotBalance(lotId)).toBe(1);
    expect(await prisma.stockLotExit.count({ where: { lotId } })).toBe(3);
  });

  it('rejects invalid quantities before touching the lot', async () => {
    const lotId = await createLot(5, 3);

    for (const quantity of [0, -1, 1.234]) {
      const response = await request(exitPath(lotId), employeeToken, 'POST', {
        quantity,
      });
      expect(response.status).toBe(400);
    }
    expect(await lotBalance(lotId)).toBe(5);
  });

  it('keeps lot exits restricted to employees of the lot company', async () => {
    const lotId = await createLot(5, 3);

    const fromOtherCompany = await request(
      exitPath(lotId),
      otherEmployeeToken,
      'POST',
      { quantity: 1 },
    );
    expect(fromOtherCompany.status).toBe(404);

    const throughOtherCompany = await request(
      exitPath(lotId, otherCompanyId),
      otherEmployeeToken,
      'POST',
      { quantity: 1 },
    );
    expect(throughOtherCompany.status).toBe(404);

    const fromOwner = await request(exitPath(lotId), ownerToken, 'POST', {
      quantity: 1,
    });
    expect(fromOwner.status).toBe(403);

    expect(await lotBalance(lotId)).toBe(5);
  });
});
