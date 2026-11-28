import { Injectable, NotFoundException } from '@nestjs/common';
import { TokenPayload } from '../../../../common/auth/jwt.service';
import { PrismaService } from '../../../../common/database/prisma.service';
import { StorageService } from '../../../../shared/storage/storage.service';
import { requireMonthlyReportReadAccess } from '../../access';
import {
  MONTHLY_REPORT_SELECT,
  MonthlyReportView,
  presentMonthlyReport,
} from '../../presenter';

export interface MonthlyReportDetails extends MonthlyReportView {
  companyId: string;
  companyName: string;
}

@Injectable()
export class GetMonthlyReportUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async execute(
    companyId: string,
    reportId: string,
    actor: TokenPayload,
  ): Promise<MonthlyReportDetails> {
    const company = await requireMonthlyReportReadAccess(
      this.prisma,
      companyId,
      actor,
    );

    const report = await this.prisma.monthlyReport.findFirst({
      where: {
        id: reportId,
        companyId: company.id,
        deletedAt: null,
      },
      select: MONTHLY_REPORT_SELECT,
    });

    if (!report) {
      throw new NotFoundException('Relatório não encontrado');
    }

    return {
      ...(await presentMonthlyReport(this.storage, report)),
      companyId: company.id,
      companyName: company.name,
    };
  }
}