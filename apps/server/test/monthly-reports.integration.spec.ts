import 'reflect-metadata';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { MonthlyReportStatus, PrismaClient, UserRole } from '@prisma/client';
import { execFileSync } from 'node:child_process';
import { randomInt, randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { AppModule } from '../src/app.module';
import { JWTService } from '../src/common/auth/jwt.service';
import { StorageService } from '../src/shared/storage/storage.service';

const url = process.env.TEST_DATABASE_URL;
const integration = url ? describe : describe.skip;

const cnpj = () =>
  Array.from({ length: 14 }, () => randomInt(0, 10)).join('');

integration('HTTP + PostgreSQL: relatórios mensais', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  let address: string;
  const runId = randomUUID();
  const companyIds: string[] = [];
  const userIds: string[] = [];

  let companyId: string;
  let otherCompanyId: string;
  let deletedCompanyId: string;
  let consultantToken: string;
  let otherConsultantToken: string;
  let ownerToken: string;
  let otherOwnerToken: string;
  let employeeToken: string;

  const reports: Record<
    'older' | 'newer' | 'deleted' | 'deletedFile' | 'missingFile' | 'other',
    { id: string; storageFileId: string }
  > = {} as never;

  const storage = {
    uploadFile: jest.fn(async () => undefined),
    deleteFile: jest.fn(async () => undefined),
    fileExists: jest.fn(async (key: string) => !key.includes('missing')),
    generatePresignedDownloadUrl: jest.fn(async ({ key }: { key: string }) => ({
      downloadUrl: `http://storage.test/${key}?signature=1`,
      expiresAt: new Date(),
    })),
    generatePresignedUploadUrl: jest.fn(),
  };

  async function request(
    path: string,
    token: string | undefined,
    method = 'GET',
    form?: Record<string, string | Blob>,
  ) {
    let body: FormData | undefined;
    if (form) {
      body = new FormData();
      for (const [key, value] of Object.entries(form)) {
        if (value instanceof Blob) body.append(key, value, `${key}.pdf`);
        else body.append(key, value);
      }
    }
    const response = await fetch(`${address}${path}`, {
      method,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body,
    });
    return { status: response.status, body: await response.json() };
  }

  const reportsPath = (company = companyId) =>
    `/companies/${company}/monthly-reports`;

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
      .useValue(storage)
      .compile();
    app = module.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.listen(0, '127.0.0.1');
    address = await app.getUrl();

    const user = async (role: UserRole, prefix: string, extra: object = {}) => {
      const created = await prisma.user.create({
        data: {
          fullName: prefix,
          email: `${prefix}-${runId}@test.invalid`,
          password: 'not-used',
          role,
          ...extra,
        },
      });
      userIds.push(created.id);
      return created;
    };
    const company = async (
      name: string,
      consultantId: string,
      ownerId: string,
      extra: object = {},
    ) => {
      const created = await prisma.company.create({
        data: { name, cnpj: cnpj(), consultantId, ownerId, ...extra },
      });
      companyIds.push(created.id);
      return created;
    };
    const report = async (
      targetCompanyId: string,
      name: string,
      createdAt: string,
      options: { reportDeleted?: boolean; fileDeleted?: boolean; key?: string } = {},
    ) => {
      const file = await prisma.storageFile.create({
        data: {
          externalId:
            options.key ?? `reports/${targetCompanyId}/${randomUUID()}.pdf`,
          mimetype: 'application/pdf',
          size: randomInt(10_000, 5_000_000),
          deletedAt: options.fileDeleted ? new Date() : null,
        },
      });
      const created = await prisma.monthlyReport.create({
        data: {
          name,
          status: MonthlyReportStatus.SATISFACTORY,
          companyId: targetCompanyId,
          storageFileId: file.id,
          createdAt: new Date(createdAt),
          deletedAt: options.reportDeleted ? new Date() : null,
        },
      });
      return { id: created.id, storageFileId: file.id };
    };

    const consultant = await user(UserRole.CONSULTANT, 'consultant');
    const otherConsultant = await user(UserRole.CONSULTANT, 'other-consultant');
    const owner = await user(UserRole.OWNER, 'owner');
    const otherOwner = await user(UserRole.OWNER, 'other-owner');

    companyId = (await company('Cozinha Central', consultant.id, owner.id)).id;
    otherCompanyId = (
      await company('Outra Cozinha', otherConsultant.id, otherOwner.id)
    ).id;
    deletedCompanyId = (
      await company('Cozinha Encerrada', consultant.id, owner.id, {
        deletedAt: new Date(),
      })
    ).id;
    const employee = await user(UserRole.EMPLOYEE, 'employee', { companyId });

    reports.older = await report(companyId, 'Relatório - Setembro', '2026-09-30T12:00:00Z');
    reports.newer = await report(companyId, 'Relatório - Outubro', '2026-10-31T12:00:00Z');
    reports.deleted = await report(companyId, 'Relatório excluído', '2026-11-01T12:00:00Z', {
      reportDeleted: true,
    });
    reports.deletedFile = await report(companyId, 'Arquivo excluído', '2026-08-31T12:00:00Z', {
      fileDeleted: true,
    });
    reports.missingFile = await report(companyId, 'Arquivo ausente', '2026-07-31T12:00:00Z', {
      key: `reports/${companyId}/missing-${randomUUID()}.pdf`,
    });
    reports.other = await report(otherCompanyId, 'Relatório de outra empresa', '2026-10-15T12:00:00Z');
    await report(deletedCompanyId, 'Relatório de empresa excluída', '2026-10-15T12:00:00Z');

    const jwt = app.get(JWTService);
    const token = (person: { id: string; email: string; role: UserRole }) =>
      jwt.signAccessToken({ sub: person.id, email: person.email, role: person.role });
    consultantToken = token(consultant);
    otherConsultantToken = token(otherConsultant);
    ownerToken = token(owner);
    otherOwnerToken = token(otherOwner);
    employeeToken = token(employee);
  });

  afterAll(async () => {
    await app?.close();
    if (prisma) {
      const fileIds = (
        await prisma.monthlyReport.findMany({
          where: { companyId: { in: companyIds } },
          select: { storageFileId: true },
        })
      ).map((item) => item.storageFileId);
      await prisma.user.deleteMany({
        where: { id: { in: userIds }, role: UserRole.EMPLOYEE },
      });
      await prisma.company.deleteMany({ where: { id: { in: companyIds } } });
      await prisma.storageFile.deleteMany({ where: { id: { in: fileIds } } });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
      await prisma.$disconnect();
    }
  });

  describe('modelo existente (monthly_reports + storage_files)', () => {
    it('mantém os índices de company_id e storage_file_id', async () => {
      const indexes = await prisma.$queryRaw<{ indexdef: string }[]>`
        SELECT indexdef FROM pg_indexes WHERE tablename = 'monthly_reports'`;
      const definitions = indexes.map((index) => index.indexdef).join('\n');

      expect(definitions).toMatch(/\(company_id\)/);
      expect(definitions).toMatch(/\(storage_file_id\)/);
    });

    it('relaciona relatório, empresa e arquivo armazenado', async () => {
      const stored = await prisma.monthlyReport.findUniqueOrThrow({
        where: { id: reports.newer.id },
        include: { company: true, storageFile: true },
      });

      expect(stored.company.id).toBe(companyId);
      expect(stored.storageFile.id).toBe(reports.newer.storageFileId);
      expect(stored.storageFile.mimetype).toBe('application/pdf');
    });

    it('impede apagar o arquivo de um relatório existente', async () => {
      await expect(
        prisma.storageFile.delete({ where: { id: reports.newer.storageFileId } }),
      ).rejects.toThrow();
    });
  });

  describe('Proprietário', () => {
    it('lista somente relatórios ativos da própria empresa, do mais recente ao mais antigo', async () => {
      const response = await request(reportsPath(), ownerToken);

      expect(response.status).toBe(200);
      expect(response.body.companyName).toBe('Cozinha Central');
      expect(response.body.reports.map((item: { id: string }) => item.id)).toEqual([
        reports.newer.id,
        reports.older.id,
        reports.deletedFile.id,
        reports.missingFile.id,
      ]);
    });

    it('apresenta os mesmos metadados armazenados no banco', async () => {
      const response = await request(reportsPath(), ownerToken);
      const stored = await prisma.monthlyReport.findUniqueOrThrow({
        where: { id: reports.newer.id },
        include: { storageFile: true },
      });

      expect(response.body.reports[0]).toEqual({
        id: stored.id,
        name: stored.name,
        status: stored.status,
        createdAt: stored.createdAt.toISOString(),
        file: {
          id: stored.storageFile.id,
          size: stored.storageFile.size,
          mimetype: stored.storageFile.mimetype,
          downloadUrl: `http://storage.test/${stored.storageFile.externalId}?signature=1`,
        },
      });
    });

    it('trata arquivo excluído e arquivo ausente no storage', async () => {
      const response = await request(reportsPath(), ownerToken);
      const byId = new Map(
        response.body.reports.map((item: { id: string }) => [item.id, item]),
      );

      expect(byId.get(reports.deletedFile.id)).toMatchObject({ file: null });
      expect(byId.get(reports.missingFile.id)).toMatchObject({
        file: { downloadUrl: null },
      });
    });

    it('detalha relatório da própria empresa', async () => {
      const response = await request(
        `${reportsPath()}/${reports.older.id}`,
        ownerToken,
        ownerToken,
      );

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: reports.older.id,
        companyId,
        companyName: 'Cozinha Central',
        file: { id: reports.older.storageFileId },
      });
      expect(response.body.file.downloadUrl).toContain('signature=1');
    });

    it('não detalha relatório excluído logicamente', async () => {
      const response = await request(
        `${reportsPath()}/${reports.deleted.id}`,
        ownerToken,
      );

      expect(response.status).toBe(404);
    });

    it('bloqueia relatórios de empresa de outro proprietário', async () => {
      expect((await request(reportsPath(otherCompanyId), ownerToken)).status).toBe(403);
      expect(
        (await request(`${reportsPath(otherCompanyId)}/${reports.other.id}`, ownerToken))
          .status,
      ).toBe(403);
      expect((await request(reportsPath(), otherOwnerToken)).status).toBe(403);
    });

    it('não acessa relatório de outra empresa pelo caminho da própria empresa', async () => {
      const response = await request(
        `${reportsPath()}/${reports.other.id}`,
        ownerToken,
      );

      expect(response.status).toBe(404);
    });

    it('não acessa empresa excluída logicamente', async () => {
      expect((await request(reportsPath(deletedCompanyId), ownerToken)).status).toBe(404);
    });

    it('não cria, edita nem exclui relatórios', async () => {
      const before = await prisma.monthlyReport.count({ where: { companyId } });

      const created = await request(reportsPath(), ownerToken, 'POST', {
        name: 'Tentativa do proprietário',
        status: MonthlyReportStatus.POOR,
        file: new Blob([Buffer.from('%PDF-1.7')], { type: 'application/pdf' }),
      });
      const updated = await request(
        `${reportsPath()}/${reports.newer.id}`,
        ownerToken,
        'PATCH',
      );
      const removed = await request(
        `${reportsPath()}/${reports.newer.id}`,
        ownerToken,
        'DELETE',
      );

      expect(created.status).toBe(403);
      expect(updated.status).toBe(404);
      expect(removed.status).toBe(404);
      expect(await prisma.monthlyReport.count({ where: { companyId } })).toBe(before);
      expect(storage.uploadFile).not.toHaveBeenCalled();
    });
  });

  describe('Consultora', () => {
    it('lista relatórios da empresa vinculada', async () => {
      const response = await request(reportsPath(), consultantToken);

      expect(response.status).toBe(200);
      expect(response.body.reports).toHaveLength(4);
    });

    it('não lista empresa sem vínculo de consultoria', async () => {
      expect((await request(reportsPath(), otherConsultantToken)).status).toBe(404);
    });

    it('continua enviando relatórios, que ficam visíveis ao proprietário', async () => {
      const created = await request(reportsPath(), consultantToken, 'POST', {
        name: 'Relatório - Novembro',
        status: MonthlyReportStatus.WARNING,
        file: new Blob([Buffer.from('%PDF-1.7')], { type: 'application/pdf' }),
      });

      expect(created.status).toBe(201);

      const listed = await request(reportsPath(), ownerToken);
      expect(listed.body.reports[0]).toMatchObject({
        id: created.body.id,
        name: 'Relatório - Novembro',
        status: MonthlyReportStatus.WARNING,
      });
    });
  });

  describe('Outros acessos', () => {
    it('bloqueia funcionário e requisição sem token', async () => {
      expect((await request(reportsPath(), employeeToken)).status).toBe(403);
      expect((await request(reportsPath(), undefined)).status).toBe(401);
    });

    it('valida os identificadores da rota', async () => {
      expect((await request('/companies/nao-e-uuid/monthly-reports', ownerToken)).status).toBe(400);
      expect((await request(`${reportsPath()}/nao-e-uuid`, ownerToken)).status).toBe(400);
    });
  });
});