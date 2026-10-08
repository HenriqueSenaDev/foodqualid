import 'reflect-metadata';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaClient, UserRole } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import * as bcrypt from 'bcrypt';
import { AppModule } from '../src/app.module';
import { JWTService } from '../src/common/auth/jwt.service';
import { MailerService } from '../src/shared/mailer/service';

const url = process.env.TEST_DATABASE_URL;
const integration = url ? describe : describe.skip;

integration('HTTP + PostgreSQL: cargo e gerência', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  let address: string;
  let companyId: string;
  let otherCompanyId: string;
  let employeeId: string;
  let oldToken: string;
  let ownerToken: string;
  let consultantToken: string;
  let otherOwnerToken: string;
  let otherConsultantToken: string;
  const legacyId = randomUUID();
  const runId = randomUUID();
  const mailer = { sendMail: jest.fn().mockResolvedValue(undefined) };
  const password = 'Local-test-password-123!';
  const dto = {
    name: 'Pessoa Teste',
    email: `employee-${runId}@test.invalid`,
    jobTitle: 'Cozinheiro',
  };

  async function request(
    path: string,
    token?: string,
    method = 'GET',
    body?: unknown,
  ) {
    const response = await fetch(`${address}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return {
      status: response.status,
      body: response.status === 204 ? undefined : await response.json(),
    };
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
    const migrationRoot = resolve('prisma');
    const initialSchema = mkdtempSync(join(tmpdir(), 'foodqualid-migration-'));
    writeFileSync(
      join(initialSchema, 'schema.prisma'),
      readFileSync(join(migrationRoot, 'schema.prisma'), 'utf8').replace(
        /^.*jobTitle.*\n/m,
        '',
      ),
    );
    for (const entry of readdirSync(join(migrationRoot, 'migrations'))) {
      if (!entry.includes('add_employee_job_title'))
        cpSync(
          join(migrationRoot, 'migrations', entry),
          join(initialSchema, 'migrations', entry),
          { recursive: true },
        );
    }
    const migrate = (schema: string) =>
      execFileSync(
        process.execPath,
        [
          require.resolve('prisma/build/index.js'),
          'migrate',
          'deploy',
          '--schema',
          schema,
        ],
        {
          env: { ...process.env, DATABASE_URL: url },
          stdio: 'pipe',
        },
      );
    migrate(join(initialSchema, 'schema.prisma'));
    prisma = new PrismaClient({ datasourceUrl: url });
    const hash = await bcrypt.hash(password, 4);
    await prisma.$executeRaw`INSERT INTO users (id, full_name, role, email, password, updated_at) VALUES (${legacyId}::uuid, 'Legado sem função', 'EMPLOYEE', ${`legacy-${runId}@test.invalid`}, ${hash}, NOW())`;
    migrate(join(migrationRoot, 'schema.prisma'));
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MailerService)
      .useValue(mailer)
      .compile();
    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.listen(0, '127.0.0.1');
    address = await app.getUrl();
    const jwt = app.get(JWTService);
    const user = async (role: UserRole, prefix: string) =>
      prisma.user.create({
        data: {
          fullName: prefix,
          email: `${prefix}-${runId}@test.invalid`,
          password: hash,
          role,
        },
      });
    const consultant = await user(UserRole.CONSULTANT, 'consultant');
    const otherConsultant = await user(UserRole.CONSULTANT, 'other-consultant');
    const owner = await user(UserRole.OWNER, 'owner');
    const otherOwner = await user(UserRole.OWNER, 'other-owner');
    const company = await prisma.company.create({
      data: {
        name: 'Empresa de teste',
        cnpj: `test-${randomUUID()}`,
        consultantId: consultant.id,
        ownerId: owner.id,
      },
    });
    const otherCompany = await prisma.company.create({
      data: {
        name: 'Outra empresa',
        cnpj: `test-${randomUUID()}`,
        consultantId: otherConsultant.id,
        ownerId: otherOwner.id,
      },
    });
    companyId = company.id;
    otherCompanyId = otherCompany.id;
    await prisma.user.update({ where: { id: legacyId }, data: { companyId } });
    const token = (u: typeof owner) =>
      jwt.signAccessToken({ sub: u.id, email: u.email, role: u.role });
    ownerToken = token(owner);
    consultantToken = token(consultant);
    otherOwnerToken = token(otherOwner);
    otherConsultantToken = token(otherConsultant);
  }, 60000);

  afterAll(async () => {
    await app?.close();
    await prisma?.$disconnect();
  });

  it('migração aditiva preserva funcionário legado sem inventar função', async () => {
    const legacy = await prisma.user.findUniqueOrThrow({
      where: { id: legacyId },
    });
    expect(legacy.jobTitle).toBeNull();
    expect(legacy.fullName).toBe('Legado sem função');
  });
  it('exige autenticação e valida função antes de cadastrar', async () => {
    expect((await request('/employees')).status).toBe(401);
    expect(
      (
        await request('/employees', ownerToken, 'POST', {
          ...dto,
          jobTitle: ' ',
        })
      ).status,
    ).toBe(400);
    expect(
      (await request('/employees', consultantToken, 'POST', dto)).status,
    ).toBe(403);
    expect(
      (
        await request('/employees', ownerToken, 'POST', {
          ...dto,
          companyId: otherCompanyId,
        })
      ).status,
    ).toBe(403);
  });
  it('cadastra, persiste função e mantém convite com senha temporária', async () => {
    const result = await request('/employees', ownerToken, 'POST', {
      ...dto,
      jobTitle: ' Cozinheiro ',
      companyId,
    });
    expect(result.status).toBe(201);
    employeeId = result.body.id;
    expect(result.body).toMatchObject({ jobTitle: 'Cozinheiro', companyId });
    expect(result.body).not.toHaveProperty('password');
    const record = await prisma.user.findUniqueOrThrow({
      where: { id: employeeId },
    });
    expect(record.jobTitle).toBe('Cozinheiro');
    expect(mailer.sendMail).toHaveBeenCalledTimes(1);
    expect(mailer.sendMail.mock.calls[0][0].html).toContain('Senha temporária');
    oldToken = app
      .get(JWTService)
      .signAccessToken({
        sub: record.id,
        email: record.email,
        role: record.role,
      });
  });
  it('lista por empresa, limita consultora à leitura e nega acesso cruzado', async () => {
    const ownerList = await request('/employees', ownerToken);
    expect(ownerList.status).toBe(200);
    expect(ownerList.body.employees.map((e: { id: string }) => e.id)).toEqual(
      expect.arrayContaining([employeeId, legacyId]),
    );
    expect(
      (await request(`/employees?companyId=${companyId}`, consultantToken)).body
        .canManage,
    ).toBe(false);
    expect(
      (await request(`/employees?companyId=${companyId}`, otherConsultantToken))
        .status,
    ).toBe(403);
    expect(
      (await request(`/employees?companyId=${companyId}`, otherOwnerToken))
        .status,
    ).toBe(403);
    expect((await request('/employees', consultantToken)).status).toBe(400);
    expect(
      (await request('/employees?companyId=invalid', ownerToken)).status,
    ).toBe(400);
    expect((await request('/employees', oldToken)).status).toBe(403);
    expect(
      (await request(`/employees/${employeeId}`, consultantToken, 'PUT', dto))
        .status,
    ).toBe(403);
    expect(
      (await request(`/employees/${employeeId}`, consultantToken, 'DELETE'))
        .status,
    ).toBe(403);
    expect(
      (await request(`/employees/${employeeId}`, otherOwnerToken, 'PUT', dto))
        .status,
    ).toBe(404);
    expect(
      (await request(`/employees/${employeeId}`, otherOwnerToken, 'DELETE'))
        .status,
    ).toBe(404);
  });
  it('edita e recarrega nome, e-mail e cargo; ignora elevação de privilégios', async () => {
    const updated = {
      name: 'Pessoa Editada',
      email: `edited-${runId}@test.invalid`,
      jobTitle: 'Auxiliar',
    };
    const result = await request(
      `/employees/${employeeId}`,
      ownerToken,
      'PUT',
      { ...updated, role: 'OWNER', companyId: otherCompanyId },
    );
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject(updated);
    const record = await prisma.user.findUniqueOrThrow({
      where: { id: employeeId },
    });
    expect(record.role).toBe(UserRole.EMPLOYEE);
    expect(record.companyId).toBe(companyId);
    const listed = (
      await request('/employees', ownerToken)
    ).body.employees.find((e: { id: string }) => e.id === employeeId);
    expect(listed).toMatchObject(updated);
    expect(
      (
        await request(`/employees/${employeeId}`, ownerToken, 'PUT', {
          ...dto,
          email: `legacy-${runId}@test.invalid`,
        })
      ).status,
    ).toBe(409);
    expect(
      (
        await request(`/employees/${employeeId}`, ownerToken, 'PUT', {
          ...dto,
          jobTitle: null,
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await request(`/employees/${employeeId}`, ownerToken, 'PUT', {
          ...dto,
          jobTitle: 'x'.repeat(121),
        })
      ).status,
    ).toBe(400);
  });
  it('exclusão lógica preserva registro, revoga token antigo e nega login', async () => {
    const before = await prisma.user.findUniqueOrThrow({
      where: { id: employeeId },
    });
    // Establish a known local password to exercise sign-in before and after deletion.
    await prisma.user.update({
      where: { id: employeeId },
      data: { password: await bcrypt.hash(password, 4) },
    });
    expect(
      (
        await request('/auth/sign-in', undefined, 'POST', {
          email: before.email,
          password,
        })
      ).status,
    ).toBe(200);
    expect(
      (await request(`/employees/${employeeId}`, ownerToken, 'DELETE')).status,
    ).toBe(204);
    const after = await prisma.user.findUniqueOrThrow({
      where: { id: employeeId },
    });
    expect(after.deletedAt).toBeInstanceOf(Date);
    expect(after.fullName).toBe(before.fullName);
    expect(after.companyId).toBe(before.companyId);
    expect(
      (await request('/employees', ownerToken)).body.employees.some(
        (e: { id: string }) => e.id === employeeId,
      ),
    ).toBe(false);
    expect((await request('/employees', oldToken)).status).toBe(401);
    expect(
      (
        await request('/auth/sign-in', undefined, 'POST', {
          email: before.email,
          password,
        })
      ).status,
    ).toBe(401);
    expect(
      (await request(`/employees/${employeeId}`, ownerToken, 'PUT', dto))
        .status,
    ).toBe(404);
    expect(
      (await request(`/employees/${employeeId}`, ownerToken, 'DELETE')).status,
    ).toBe(404);
    expect(
      (
        await request('/employees', ownerToken, 'POST', {
          ...dto,
          email: before.email,
        })
      ).status,
    ).toBe(409);
  });
});
