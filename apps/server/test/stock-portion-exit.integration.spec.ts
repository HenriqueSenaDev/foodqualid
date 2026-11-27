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

integration('HTTP + PostgreSQL: saída de porção', () => {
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

  const exitPath = (portionId: string, company = companyId) =>
    `/companies/${company}/stock/portions/${portionId}/exit`;

  async function createPortion(lotQuantity: number, quantity: number) {
    const lotId = await createLot(lotQuantity, 4);
    const response = await request(
      `/companies/${companyId}/stock/lots/${lotId}/portions`,
      employeeToken,
      'POST',
      { quantity },
    );
    expect(response.status).toBe(201);
    return { lotId, portionId: response.body.id as string };
  }

  async function listedPortionIds() {
    const response = await request(
      `/companies/${companyId}/stock/portions`,
      employeeToken,
    );
    expect(response.status).toBe(200);
    return response.body.map((portion: { id: string }) => portion.id);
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

  it('consumes the whole portion, records the exit and removes it from the list', async () => {
    const { lotId, portionId } = await createPortion(12, 3);
    expect(await listedPortionIds()).toContain(portionId);

    const response = await request(exitPath(portionId), employeeToken, 'POST');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: portionId,
      status: 'CONSUMED',
      originalQuantity: 3,
      availableQuantity: 0,
      exitedById: employeeId,
    });
    expect(Date.parse(response.body.exitedAt)).not.toBeNaN();
    expect(await listedPortionIds()).not.toContain(portionId);

    const stored = await prisma.stockPortion.findUniqueOrThrow({
      where: { id: portionId },
    });
    expect(stored.status).toBe('CONSUMED');
    expect(stored.exitedById).toBe(employeeId);
    expect(await lotBalance(lotId)).toBe(9);
  });

  it('does not let the same portion leave twice', async () => {
    const { portionId } = await createPortion(5, 2);

    const first = await request(exitPath(portionId), employeeToken, 'POST');
    expect(first.status).toBe(200);

    const again = await request(exitPath(portionId), employeeToken, 'POST');
    expect(again.status).toBe(409);
    expect(again.body.message).toBe('A porção já saiu do estoque');
  });

  it('lets only one of concurrent exits of the same portion succeed', async () => {
    const { portionId } = await createPortion(6, 2);

    const responses = await Promise.all(
      Array.from({ length: 4 }, () =>
        request(exitPath(portionId), employeeToken, 'POST'),
      ),
    );

    expect(responses.filter((response) => response.status === 200)).toHaveLength(1);
    expect(responses.filter((response) => response.status === 409)).toHaveLength(3);
  });

  it('keeps portion exits restricted to employees of the portion company', async () => {
    const { portionId } = await createPortion(5, 1);

    const fromOtherCompany = await request(
      exitPath(portionId),
      otherEmployeeToken,
      'POST',
    );
    expect(fromOtherCompany.status).toBe(404);

    const throughOtherCompany = await request(
      exitPath(portionId, otherCompanyId),
      otherEmployeeToken,
      'POST',
    );
    expect(throughOtherCompany.status).toBe(404);

    const fromOwner = await request(exitPath(portionId), ownerToken, 'POST');
    expect(fromOwner.status).toBe(403);

    expect(await listedPortionIds()).toContain(portionId);
  });
});
