import { Injectable } from '@nestjs/common';
import { TokenPayload } from '../../../../common/auth/jwt.service';
import { PrismaService } from '../../../../common/database/prisma.service';
import { StorageService } from '../../../../shared/storage/storage.service';
import { requireMonthlyReportReadAccess } from '../../access';
import {
  MONTHLY_REPORT_SELECT,
  MonthlyReportView,
  presentMonthlyReport,
} from '../../presenter';

export type MonthlyReportListItem = MonthlyReportView;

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
    actor: TokenPayload,
  ): Promise<ListMonthlyReportsResponse> {
    const company = await requireMonthlyReportReadAccess(
      this.prisma,
      companyId,
      actor,
    );

    const reports = await this.prisma.monthlyReport.findMany({
      where: {
        companyId: company.id,
        deletedAt: null,
      },
      select: MONTHLY_REPORT_SELECT,
      orderBy: {
        createdAt: 'desc',
      },
    });

    return {
      companyName: company.name,
      reports: await Promise.all(
        reports.map((report) => presentMonthlyReport(this.storage, report)),
      ),
    };
  }
}