import { Injectable, NotFoundException } from '@nestjs/common';
import { MonthlyReportStatus } from '@prisma/client';
import { PrismaService } from '../../../../common/database/prisma.service';
import { StorageService } from '../../../../shared/storage/storage.service';

export interface MonthlyReportListItem {
  id: string;
  name: string;
  status: MonthlyReportStatus;
  createdAt: Date;
  file: {
    id: string;
    size: number;
    mimetype: string;
    downloadUrl: string;
  };
}

export interface ListMonthlyReportsResponse {
  companyName: string;
  reports: MonthlyReportListItem[];
}

@Injectable()
export class ListMonthlyReportsUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async execute(
    companyId: string,
    consultantId: string,
  ): Promise<ListMonthlyReportsResponse> {
    const company = await this.prisma.company.findFirst({
      where: {
        id: companyId,
        consultantId,
        deletedAt: null,
      },
    });

    if (!company) {
      throw new NotFoundException('Empresa não encontrada');
    }

    const reports = await this.prisma.monthlyReport.findMany({
      where: {
        companyId,
        deletedAt: null,
      },
      include: {
        storageFile: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    const formattedReports = await Promise.all(
      reports.map(async (report) => {
        let downloadUrl = '';
        try {
          const result = await this.storage.generatePresignedDownloadUrl({
            key: report.storageFile.externalId,
          });
          downloadUrl = result.downloadUrl;
        } catch {
          downloadUrl = '';
        }

        return {
          id: report.id,
          name: report.name,
          status: report.status,
          createdAt: report.createdAt,
          file: {
            id: report.storageFile.id,
            size: report.storageFile.size,
            mimetype: report.storageFile.mimetype,
            downloadUrl,
          },
        };
      }),
    );

    return {
      companyName: company.name,
      reports: formattedReports,
    };
  }
}
