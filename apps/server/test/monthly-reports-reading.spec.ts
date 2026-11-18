import 'reflect-metadata';
import {
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
  RequestMethod,
  UnauthorizedException,
} from '@nestjs/common';
import { METHOD_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { MonthlyReportStatus, UserRole } from '@prisma/client';
import { TokenPayload } from '../src/common/auth/jwt.service';
import { RolesGuard } from '../src/common/auth/roles.guard';
import { PrismaService } from '../src/common/database/prisma.service';
import { CreateMonthlyReportController } from '../src/domain/monthly-reports/use-cases/create/controller';
import { GetMonthlyReportController } from '../src/domain/monthly-reports/use-cases/get/controller';
import { GetMonthlyReportUseCase } from '../src/domain/monthly-reports/use-cases/get/use-case';
import { ListMonthlyReportsController } from '../src/domain/monthly-reports/use-cases/list/controller';
import { ListMonthlyReportsUseCase } from '../src/domain/monthly-reports/use-cases/list/use-case';
import { StorageService } from '../src/shared/storage/storage.service';

const companyId = '7a1d0c2e-0000-4000-8000-000000000001';
const otherCompanyId = '7a1d0c2e-0000-4000-8000-000000000002';
const reportId = '7a1d0c2e-0000-4000-8000-0000000000a1';

const ownerUser: TokenPayload = {
  sub: '7a1d0c2e-0000-4000-8000-0000000000b1',
  email: 'proprietario@foodqualid.com',
  role: UserRole.OWNER,
};

const otherOwnerUser: TokenPayload = {
  sub: '7a1d0c2e-0000-4000-8000-0000000000b2',
  email: 'outro.proprietario@foodqualid.com',
  role: UserRole.OWNER,
};

const consultantUser: TokenPayload = {
  sub: '7a1d0c2e-0000-4000-8000-0000000000c1',
  email: 'consultora@foodqualid.com',
  role: UserRole.CONSULTANT,
};

const employeeUser: TokenPayload = {
  sub: '7a1d0c2e-0000-4000-8000-0000000000e1',
  email: 'funcionario@foodqualid.com',
  role: UserRole.EMPLOYEE,
};

const companies = [
  {
    id: companyId,
    name: 'Cantina Maré Alta',
    ownerId: ownerUser.sub,
    consultantId: consultantUser.sub,
    deletedAt: null as Date | null,
  },
  {
    id: otherCompanyId,
    name: 'Outra Cozinha',
    ownerId: otherOwnerUser.sub,
    consultantId: consultantUser.sub,
    deletedAt: null as Date | null,
  },
];

function matches(record: Record<string, unknown>, where: Record<string, unknown>) {
  return Object.entries(where).every(([key, value]) => record[key] === value);
}

function storedReport(overrides: Record<string, unknown> = {}) {
  return {
    id: reportId,
    name: 'Relatório mensal - Outubro/2026',
    status: MonthlyReportStatus.WARNING,
    createdAt: new Date('2026-10-31T12:00:00.000Z'),
    storageFile: {
      id: 'file-1',
      externalId: `reports/${companyId}/file-1.pdf`,
      size: 2_500_000,
      mimetype: 'application/pdf',
      deletedAt: null,
    },
    ...overrides,
  };
}

function setup() {
  const prisma = {
    company: {
      findFirst: jest.fn(({ where, select }) => {
        const company = companies.find((item) => matches(item, where));
        if (!company) return Promise.resolve(null);
        return Promise.resolve(
          Object.fromEntries(
            Object.keys(select).map((key) => [
              key,
              company[key as keyof typeof company],
            ]),
          ),
        );
      }),
    },
    monthlyReport: {
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn().mockResolvedValue(null),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  const storage = {
    fileExists: jest.fn().mockResolvedValue(true),
    generatePresignedDownloadUrl: jest.fn(async ({ key }: { key: string }) => ({
      downloadUrl: `https://storage.example.com/${key}?signature=abc`,
      expiresAt: new Date(),
    })),
    uploadFile: jest.fn(),
    deleteFile: jest.fn(),
  };

  const listUseCase = new ListMonthlyReportsUseCase(
    prisma as unknown as PrismaService,
    storage as unknown as StorageService,
  );
  const getUseCase = new GetMonthlyReportUseCase(
    prisma as unknown as PrismaService,
    storage as unknown as StorageService,
  );

  return { prisma, storage, listUseCase, getUseCase };
}

describe('visualização de relatórios mensais — autorização e isolamento', () => {
  describe('Proprietário (OWNER)', () => {
    it('lista os relatórios da própria empresa com metadados e URL assinada', async () => {
      const { prisma, storage, listUseCase } = setup();
      prisma.monthlyReport.findMany.mockResolvedValue([storedReport()]);

      const result = await listUseCase.execute(companyId, ownerUser);

      expect(result).toEqual({
        companyName: 'Cantina Maré Alta',
        reports: [
          {
            id: reportId,
            name: 'Relatório mensal - Outubro/2026',
            status: MonthlyReportStatus.WARNING,
            createdAt: new Date('2026-10-31T12:00:00.000Z'),
            file: {
              id: 'file-1',
              size: 2_500_000,
              mimetype: 'application/pdf',
              downloadUrl: `https://storage.example.com/reports/${companyId}/file-1.pdf?signature=abc`,
            },
          },
        ],
      });
      expect(storage.generatePresignedDownloadUrl).toHaveBeenCalledWith({
        key: `reports/${companyId}/file-1.pdf`,
      });
    });

    it('consulta apenas relatórios ativos da empresa, do mais recente ao mais antigo', async () => {
      const { prisma, listUseCase } = setup();

      await listUseCase.execute(companyId, ownerUser);

      expect(prisma.company.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: companyId, deletedAt: null },
        }),
      );
      expect(prisma.monthlyReport.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { companyId, deletedAt: null },
          orderBy: { createdAt: 'desc' },
        }),
      );
    });

    it('retorna erro de autorização para empresa de outro proprietário', async () => {
      const { prisma, listUseCase, getUseCase } = setup();

      await expect(
        listUseCase.execute(otherCompanyId, ownerUser),
      ).rejects.toThrow(ForbiddenException);
      await expect(
        getUseCase.execute(otherCompanyId, reportId, ownerUser),
      ).rejects.toThrow(ForbiddenException);
      expect(prisma.monthlyReport.findMany).not.toHaveBeenCalled();
      expect(prisma.monthlyReport.findFirst).not.toHaveBeenCalled();
    });

    it('retorna 404 para empresa inexistente ou excluída logicamente', async () => {
      const { listUseCase } = setup();

      await expect(
        listUseCase.execute('7a1d0c2e-0000-4000-8000-0000000000ff', ownerUser),
      ).rejects.toThrow(NotFoundException);

      companies[0].deletedAt = new Date();
      try {
        await expect(listUseCase.execute(companyId, ownerUser)).rejects.toThrow(
          NotFoundException,
        );
      } finally {
        companies[0].deletedAt = null;
      }
    });

    it('detalha um relatório da própria empresa', async () => {
      const { prisma, getUseCase } = setup();
      prisma.monthlyReport.findFirst.mockResolvedValue(storedReport());

      const result = await getUseCase.execute(companyId, reportId, ownerUser);

      expect(prisma.monthlyReport.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: reportId, companyId, deletedAt: null },
        }),
      );
      expect(result).toMatchObject({
        id: reportId,
        companyId,
        companyName: 'Cantina Maré Alta',
        status: MonthlyReportStatus.WARNING,
        file: { id: 'file-1', mimetype: 'application/pdf', size: 2_500_000 },
      });
      expect(result.file?.downloadUrl).toContain('signature=abc');
    });

    it('retorna 404 para relatório excluído ou de outra empresa', async () => {
      const { prisma, getUseCase } = setup();
      prisma.monthlyReport.findFirst.mockResolvedValue(null);

      await expect(
        getUseCase.execute(companyId, reportId, ownerUser),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('Consultora (CONSULTANT)', () => {
    it('mantém a validação pelo vínculo de consultoria', async () => {
      const { prisma, listUseCase } = setup();
      prisma.monthlyReport.findMany.mockResolvedValue([storedReport()]);

      const result = await listUseCase.execute(companyId, consultantUser);

      expect(prisma.company.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: companyId,
            consultantId: consultantUser.sub,
            deletedAt: null,
          },
        }),
      );
      expect(result.reports).toHaveLength(1);
    });

    it('retorna 404 para empresa sem vínculo de consultoria', async () => {
      const { listUseCase } = setup();
      const unrelatedConsultant = { ...consultantUser, sub: 'outra-consultora' };

      await expect(
        listUseCase.execute(companyId, unrelatedConsultant),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('Outros perfis e autenticação', () => {
    it('bloqueia funcionário', async () => {
      const { prisma, listUseCase, getUseCase } = setup();

      await expect(listUseCase.execute(companyId, employeeUser)).rejects.toThrow(
        ForbiddenException,
      );
      await expect(
        getUseCase.execute(companyId, reportId, employeeUser),
      ).rejects.toThrow(ForbiddenException);
      expect(prisma.company.findFirst).not.toHaveBeenCalled();
    });

    it('rejeita chamadas sem usuário autenticado', async () => {
      const { listUseCase } = setup();

      await expect(
        listUseCase.execute(companyId, undefined as unknown as TokenPayload),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('Arquivo e URL assinada', () => {
    it('não gera URL quando o arquivo não existe no storage', async () => {
      const { prisma, storage, listUseCase } = setup();
      prisma.monthlyReport.findMany.mockResolvedValue([storedReport()]);
      storage.fileExists.mockResolvedValue(false);

      const result = await listUseCase.execute(companyId, ownerUser);

      expect(result.reports[0].file).toEqual({
        id: 'file-1',
        size: 2_500_000,
        mimetype: 'application/pdf',
        downloadUrl: null,
      });
      expect(storage.generatePresignedDownloadUrl).not.toHaveBeenCalled();
    });

    it('retorna URL nula quando a assinatura falha', async () => {
      const { prisma, storage, listUseCase } = setup();
      prisma.monthlyReport.findMany.mockResolvedValue([storedReport()]);
      storage.generatePresignedDownloadUrl.mockRejectedValue(
        new Error('storage indisponível'),
      );

      const result = await listUseCase.execute(companyId, ownerUser);

      expect(result.reports[0].file?.downloadUrl).toBeNull();
    });

    it('ainda assina a URL quando a verificação de existência falha', async () => {
      const { prisma, storage, listUseCase } = setup();
      prisma.monthlyReport.findMany.mockResolvedValue([storedReport()]);
      storage.fileExists.mockRejectedValue(new Error('timeout'));

      const result = await listUseCase.execute(companyId, ownerUser);

      expect(result.reports[0].file?.downloadUrl).toContain('signature=abc');
    });

    it('omite o arquivo quando o registro em storage_files foi excluído', async () => {
      const { prisma, storage, listUseCase } = setup();
      prisma.monthlyReport.findMany.mockResolvedValue([
        storedReport({
          storageFile: {
            id: 'file-1',
            externalId: `reports/${companyId}/file-1.pdf`,
            size: 2_500_000,
            mimetype: 'application/pdf',
            deletedAt: new Date('2026-11-01T00:00:00.000Z'),
          },
        }),
      ]);

      const result = await listUseCase.execute(companyId, ownerUser);

      expect(result.reports[0].file).toBeNull();
      expect(storage.fileExists).not.toHaveBeenCalled();
      expect(storage.generatePresignedDownloadUrl).not.toHaveBeenCalled();
    });

    it('não altera relatórios nem arquivos durante a leitura', async () => {
      const { prisma, storage, listUseCase, getUseCase } = setup();
      prisma.monthlyReport.findMany.mockResolvedValue([storedReport()]);
      prisma.monthlyReport.findFirst.mockResolvedValue(storedReport());

      await listUseCase.execute(companyId, ownerUser);
      await getUseCase.execute(companyId, reportId, ownerUser);

      expect(prisma.monthlyReport.create).not.toHaveBeenCalled();
      expect(prisma.monthlyReport.update).not.toHaveBeenCalled();
      expect(prisma.monthlyReport.delete).not.toHaveBeenCalled();
      expect(storage.uploadFile).not.toHaveBeenCalled();
      expect(storage.deleteFile).not.toHaveBeenCalled();
    });
  });

  describe('Guards e rotas', () => {
    const guard = new RolesGuard(new Reflector());

    const contextFor = (target: any, role: UserRole) =>
      ({
        getHandler: () => target.prototype.handle,
        getClass: () => target,
        switchToHttp: () => ({
          getRequest: () => ({ user: { sub: 'user-id', role } }),
        }),
      }) as unknown as ExecutionContext;

    it('permite CONSULTANT e OWNER na listagem e no detalhe', () => {
      for (const role of [UserRole.CONSULTANT, UserRole.OWNER]) {
        expect(
          guard.canActivate(contextFor(ListMonthlyReportsController, role)),
        ).toBe(true);
        expect(
          guard.canActivate(contextFor(GetMonthlyReportController, role)),
        ).toBe(true);
      }
    });

    it('bloqueia EMPLOYEE na listagem e no detalhe', () => {
      expect(() =>
        guard.canActivate(
          contextFor(ListMonthlyReportsController, UserRole.EMPLOYEE),
        ),
      ).toThrow(ForbiddenException);
      expect(() =>
        guard.canActivate(
          contextFor(GetMonthlyReportController, UserRole.EMPLOYEE),
        ),
      ).toThrow(ForbiddenException);
    });

    it('expõe somente leitura para o proprietário: nenhuma rota de edição ou exclusão', () => {
      const methods = [
        ListMonthlyReportsController,
        GetMonthlyReportController,
        CreateMonthlyReportController,
      ].map((controller) =>
        Reflect.getMetadata(METHOD_METADATA, controller.prototype.handle),
      );

      expect(methods).toEqual([
        RequestMethod.GET,
        RequestMethod.GET,
        RequestMethod.POST,
      ]);
    });
  });
});