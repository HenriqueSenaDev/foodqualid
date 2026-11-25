import 'reflect-metadata';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { MonthlyReportStatus, UserRole } from '@prisma/client';
import { CreateMonthlyReportUseCase } from '../src/domain/monthly-reports/use-cases/create/use-case';
import { CreateMonthlyReportController } from '../src/domain/monthly-reports/use-cases/create/controller';
import { ListMonthlyReportsUseCase } from '../src/domain/monthly-reports/use-cases/list/use-case';
import { ListMonthlyReportsController } from '../src/domain/monthly-reports/use-cases/list/controller';
import { DeleteMonthlyReportUseCase } from '../src/domain/monthly-reports/use-cases/delete/use-case';
import { DeleteMonthlyReportController } from '../src/domain/monthly-reports/use-cases/delete/controller';

describe('Monthly Reports Domain', () => {
  let mockPrisma: any;
  let mockStorage: any;

  beforeEach(() => {
    mockPrisma = {
      company: {
        findFirst: jest.fn(),
      },
      storageFile: {
        create: jest.fn(),
        updateMany: jest.fn(),
      },
      monthlyReport: {
        create: jest.fn(),
        findMany: jest.fn(),
        findFirst: jest.fn(),
        updateMany: jest.fn(),
      },
      $transaction: jest.fn(async (cb: any) => cb(mockPrisma)),
    };

    mockStorage = {
      uploadFile: jest.fn().mockResolvedValue(undefined),
      generatePresignedDownloadUrl: jest.fn().mockResolvedValue({
        downloadUrl: 'http://localhost:9000/foodqualid-uploads/report.pdf',
        expiresAt: new Date(),
      }),
    };
  });

  describe('CreateMonthlyReportUseCase', () => {
    it('throws BadRequestException if no file is provided', async () => {
      const useCase = new CreateMonthlyReportUseCase(mockPrisma, mockStorage);
      await expect(
        useCase.execute('company-1', 'consultant-1', {
          name: 'Relatório mensal - Agosto/2026',
          status: MonthlyReportStatus.SATISFACTORY,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException if file is not a PDF', async () => {
      const useCase = new CreateMonthlyReportUseCase(mockPrisma, mockStorage);
      const fakeFile = {
        mimetype: 'image/png',
        buffer: Buffer.from('test'),
        size: 1024,
      } as Express.Multer.File;

      await expect(
        useCase.execute(
          'company-1',
          'consultant-1',
          {
            name: 'Relatório mensal - Agosto/2026',
            status: MonthlyReportStatus.SATISFACTORY,
          },
          fakeFile,
        ),
      ).rejects.toThrow('O arquivo deve ser um documento PDF');
    });

    it('throws NotFoundException if company does not belong to consultant', async () => {
      mockPrisma.company.findFirst.mockResolvedValue(null);
      const useCase = new CreateMonthlyReportUseCase(mockPrisma, mockStorage);
      const fakeFile = {
        mimetype: 'application/pdf',
        buffer: Buffer.from('%PDF-1.4'),
        size: 2048,
      } as Express.Multer.File;

      await expect(
        useCase.execute(
          'company-1',
          'consultant-1',
          {
            name: 'Relatório mensal - Agosto/2026',
            status: MonthlyReportStatus.SATISFACTORY,
          },
          fakeFile,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('uploads file to storage and creates storage_file and monthly_report inside a transaction', async () => {
      mockPrisma.company.findFirst.mockResolvedValue({
        id: 'company-1',
        name: 'Cozinha Central',
      });
      mockPrisma.storageFile.create.mockResolvedValue({
        id: 'file-uuid-1',
        externalId: 'reports/company-1/123.pdf',
        mimetype: 'application/pdf',
        size: 2048,
      });
      mockPrisma.monthlyReport.create.mockResolvedValue({
        id: 'report-uuid-1',
        name: 'Relatório mensal - Agosto/2026',
        status: MonthlyReportStatus.SATISFACTORY,
        companyId: 'company-1',
        storageFileId: 'file-uuid-1',
        createdAt: new Date(),
      });

      const useCase = new CreateMonthlyReportUseCase(mockPrisma, mockStorage);
      const fakeFile = {
        mimetype: 'application/pdf',
        buffer: Buffer.from('%PDF-1.4'),
        size: 2048,
      } as Express.Multer.File;

      const result = await useCase.execute(
        'company-1',
        'consultant-1',
        {
          name: 'Relatório mensal - Agosto/2026',
          status: MonthlyReportStatus.SATISFACTORY,
        },
        fakeFile,
      );

      expect(mockStorage.uploadFile).toHaveBeenCalledWith(
        expect.objectContaining({
          contentType: 'application/pdf',
        }),
      );
      expect(mockPrisma.$transaction).toHaveBeenCalled();
      expect(mockPrisma.storageFile.create).toHaveBeenCalled();
      expect(mockPrisma.monthlyReport.create).toHaveBeenCalledWith({
        data: {
          name: 'Relatório mensal - Agosto/2026',
          status: MonthlyReportStatus.SATISFACTORY,
          companyId: 'company-1',
          storageFileId: 'file-uuid-1',
        },
      });
      expect(result.file.downloadUrl).toBe(
        'http://localhost:9000/foodqualid-uploads/report.pdf',
      );
    });
  });

  describe('ListMonthlyReportsUseCase', () => {
    it('throws NotFoundException if company not found for consultant', async () => {
      mockPrisma.company.findFirst.mockResolvedValue(null);
      const useCase = new ListMonthlyReportsUseCase(mockPrisma, mockStorage);

      await expect(useCase.execute('company-1', 'consultant-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('lists reports with presigned download URLs', async () => {
      mockPrisma.company.findFirst.mockResolvedValue({
        id: 'company-1',
        name: 'Cozinha Central',
      });
      mockPrisma.monthlyReport.findMany.mockResolvedValue([
        {
          id: 'report-1',
          name: 'Relatório mensal - Agosto/2026',
          status: MonthlyReportStatus.SATISFACTORY,
          createdAt: new Date('2026-08-30'),
          storageFile: {
            id: 'file-1',
            externalId: 'reports/company-1/report-1.pdf',
            size: 2500000,
            mimetype: 'application/pdf',
          },
        },
      ]);

      const useCase = new ListMonthlyReportsUseCase(mockPrisma, mockStorage);
      const result = await useCase.execute('company-1', 'consultant-1');

      expect(result.companyName).toBe('Cozinha Central');
      expect(result.reports).toHaveLength(1);
      expect(result.reports[0].file.downloadUrl).toBe(
        'http://localhost:9000/foodqualid-uploads/report.pdf',
      );
    });
  });

  describe('DeleteMonthlyReportUseCase', () => {
    const companyId = 'company-1';
    const reportId = 'report-1';
    const consultantId = 'consultant-1';

    beforeEach(() => {
      mockPrisma.company.findFirst.mockResolvedValue({ id: companyId });
      mockPrisma.monthlyReport.findFirst.mockResolvedValue({
        id: reportId,
        storageFileId: 'file-1',
      });
      mockPrisma.monthlyReport.updateMany.mockResolvedValue({ count: 1 });
      mockPrisma.storageFile.updateMany.mockResolvedValue({ count: 1 });
    });

    it('responde 404 quando a empresa não pertence à consultora', async () => {
      mockPrisma.company.findFirst.mockResolvedValue(null);
      const useCase = new DeleteMonthlyReportUseCase(mockPrisma);

      await expect(
        useCase.execute(companyId, reportId, 'outra-consultora'),
      ).rejects.toThrow('Empresa não encontrada');

      expect(mockPrisma.company.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: companyId, consultantId: 'outra-consultora', deletedAt: null },
        }),
      );
      expect(mockPrisma.monthlyReport.findFirst).not.toHaveBeenCalled();
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    it('responde 404 quando o relatório não é da empresa ou já foi excluído', async () => {
      mockPrisma.monthlyReport.findFirst.mockResolvedValue(null);
      const useCase = new DeleteMonthlyReportUseCase(mockPrisma);

      await expect(useCase.execute(companyId, reportId, consultantId)).rejects.toThrow(
        'Relatório não encontrado',
      );

      expect(mockPrisma.monthlyReport.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: reportId, companyId, deletedAt: null },
        }),
      );
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    it('exclui logicamente o relatório e o arquivo na mesma transação', async () => {
      const useCase = new DeleteMonthlyReportUseCase(mockPrisma);

      await expect(
        useCase.execute(companyId, reportId, consultantId),
      ).resolves.toBeUndefined();

      expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
      expect(mockPrisma.monthlyReport.updateMany).toHaveBeenCalledWith({
        where: { id: reportId, companyId, deletedAt: null },
        data: { deletedAt: expect.any(Date) },
      });
      expect(mockPrisma.storageFile.updateMany).toHaveBeenCalledWith({
        where: { id: 'file-1', deletedAt: null },
        data: { deletedAt: expect.any(Date) },
      });

      const reportDeletedAt =
        mockPrisma.monthlyReport.updateMany.mock.calls[0][0].data.deletedAt;
      const fileDeletedAt =
        mockPrisma.storageFile.updateMany.mock.calls[0][0].data.deletedAt;
      expect(fileDeletedAt).toBe(reportDeletedAt);
    });

    it('não remove o arquivo se outra requisição já excluiu o relatório', async () => {
      mockPrisma.monthlyReport.updateMany.mockResolvedValue({ count: 0 });
      const useCase = new DeleteMonthlyReportUseCase(mockPrisma);

      await expect(useCase.execute(companyId, reportId, consultantId)).rejects.toThrow(
        NotFoundException,
      );
      expect(mockPrisma.storageFile.updateMany).not.toHaveBeenCalled();
    });

    it('propaga a falha ao marcar o arquivo para a transação ser desfeita', async () => {
      mockPrisma.storageFile.updateMany.mockRejectedValue(new Error('db down'));
      const useCase = new DeleteMonthlyReportUseCase(mockPrisma);

      await expect(useCase.execute(companyId, reportId, consultantId)).rejects.toThrow(
        'db down',
      );
    });
  });

  describe('Controllers role security', () => {
    it('DeleteMonthlyReportController rejects non-consultants with 403', () => {
      const mockUseCase: any = { execute: jest.fn() };
      const controller = new DeleteMonthlyReportController(mockUseCase);

      for (const role of [UserRole.OWNER, UserRole.EMPLOYEE]) {
        const request: any = { user: { sub: 'user-1', role } };
        expect(() => controller.handle('company-1', 'report-1', request)).toThrow(
          ForbiddenException,
        );
      }
      expect(mockUseCase.execute).not.toHaveBeenCalled();
    });

    it('DeleteMonthlyReportController passes the consultant id to the use case', async () => {
      const mockUseCase: any = { execute: jest.fn().mockResolvedValue(undefined) };
      const controller = new DeleteMonthlyReportController(mockUseCase);
      const request: any = { user: { sub: 'consultant-1', role: UserRole.CONSULTANT } };

      await controller.handle('company-1', 'report-1', request);

      expect(mockUseCase.execute).toHaveBeenCalledWith(
        'company-1',
        'report-1',
        'consultant-1',
      );
    });

    it('CreateMonthlyReportController rejects non-consultants with 403', async () => {
      const mockUseCase: any = { execute: jest.fn() };
      const controller = new CreateMonthlyReportController(mockUseCase);

      const request: any = {
        user: { sub: 'user-1', role: UserRole.EMPLOYEE },
      };

      expect(() =>
        controller.handle(
          'company-1',
          {
            name: 'Relatório',
            status: MonthlyReportStatus.SATISFACTORY,
          },
          undefined,
          request,
        ),
      ).toThrow(ForbiddenException);
    });

    it('ListMonthlyReportsController rejects non-consultants with 403', async () => {
      const mockUseCase: any = { execute: jest.fn() };
      const controller = new ListMonthlyReportsController(mockUseCase);

      const request: any = {
        user: { sub: 'user-1', role: UserRole.OWNER },
      };

      expect(() => controller.handle('company-1', request)).toThrow(
        ForbiddenException,
      );
    });
  });
});