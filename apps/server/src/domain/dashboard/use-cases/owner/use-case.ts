import { Injectable, NotFoundException } from '@nestjs/common';
import {
  Prisma,
  StockPortionStatus,
  TrainingStatus,
  UserRole,
} from '@prisma/client';
import { PrismaService } from '../../../../common/database/prisma.service';
import { StorageService } from '../../../../shared/storage/storage.service';
import {
  fromDateOnly,
  todayInSaoPaulo,
  toDateOnly,
} from '../../../trainings/schedule';
import {
  addDays,
  buildMonthlyReportAlert,
  buildOverdueTrainingAlerts,
  buildStockAlerts,
  DashboardAlert,
  EXPIRING_SOON_DAYS,
  monthlyReportWindowStart,
} from '../../alerts';

export interface OwnerDashboardResponse {
  company: {
    id: string;
    name: string;
    address: string | null;
    /** Data da última inspeção (checklist) registrada na empresa. */
    lastVisitAt: Date | null;
  };
  alerts: DashboardAlert[];
}

/**
 * Resumo da tela inicial do Proprietário: dados da empresa e alertas.
 *
 * Só responde para o proprietário da empresa informada, e toda consulta
 * filtra pelo companyId: nada de outra empresa entra no resultado.
 */
@Injectable()
export class GetOwnerDashboardUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async execute(
    companyId: string,
    ownerId: string,
    now: Date = new Date(),
  ): Promise<OwnerDashboardResponse> {
    const company = await this.prisma.company.findFirst({
      where: {
        id: companyId,
        ownerId,
        deletedAt: null,
        owner: { deletedAt: null },
      },
      select: { id: true, name: true, address: true },
    });

    if (!company) {
      throw new NotFoundException('Empresa não encontrada');
    }

    const today = todayInSaoPaulo(now);
    const expiringLimit = fromDateOnly(addDays(today, EXPIRING_SOON_DAYS));
    const withBalance = { gt: new Prisma.Decimal(0) };

    const [lots, portions, trainings, activeEmployees, lastChecklist, report] =
      await Promise.all([
        this.prisma.stockLot.findMany({
          where: {
            companyId,
            availableQuantity: withBalance,
            originalExpirationDate: { lte: expiringLimit },
            product: { deletedAt: null },
          },
          select: {
            originalExpirationDate: true,
            product: { select: { name: true } },
          },
        }),
        this.prisma.stockPortion.findMany({
          where: {
            companyId,
            status: StockPortionStatus.AVAILABLE,
            availableQuantity: withBalance,
            product: { deletedAt: null },
            lot: { originalExpirationDate: { lte: expiringLimit } },
          },
          select: {
            product: { select: { name: true } },
            lot: { select: { originalExpirationDate: true } },
          },
        }),
        this.prisma.training.findMany({
          where: {
            companyId,
            deletedAt: null,
            status: TrainingStatus.SCHEDULED,
            scheduledDate: { lt: fromDateOnly(today) },
          },
          select: { id: true, title: true, status: true, scheduledDate: true },
        }),
        this.prisma.user.count({
          where: { companyId, role: UserRole.EMPLOYEE, deletedAt: null },
        }),
        this.prisma.checklist.findFirst({
          where: { companyId },
          orderBy: { createdAt: 'desc' },
          select: { createdAt: true },
        }),
        this.prisma.monthlyReport.findFirst({
          where: {
            companyId,
            deletedAt: null,
            createdAt: { gte: monthlyReportWindowStart(now) },
          },
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            name: true,
            createdAt: true,
            storageFile: { select: { externalId: true } },
          },
        }),
      ]);

    const stockAlerts = buildStockAlerts(
      [
        ...lots.map((lot) => ({
          productName: lot.product.name,
          expirationDate: toDateOnly(lot.originalExpirationDate),
        })),
        ...portions.map((portion) => ({
          productName: portion.product.name,
          expirationDate: toDateOnly(portion.lot.originalExpirationDate),
        })),
      ],
      today,
    );

    const trainingAlerts = buildOverdueTrainingAlerts(
      trainings.map((training) => ({
        id: training.id,
        title: training.title,
        status: training.status,
        scheduledDate: toDateOnly(training.scheduledDate),
      })),
      activeEmployees,
      today,
    );

    const reportAlert = buildMonthlyReportAlert(
      report,
      report ? await this.downloadUrl(report.storageFile.externalId) : '',
      now,
    );

    return {
      company: {
        id: company.id,
        name: company.name,
        address: company.address,
        lastVisitAt: lastChecklist?.createdAt ?? null,
      },
      alerts: [...stockAlerts, ...trainingAlerts, ...(reportAlert ? [reportAlert] : [])],
    };
  }

  private async downloadUrl(key: string): Promise<string> {
    try {
      const { downloadUrl } = await this.storage.generatePresignedDownloadUrl({ key });
      return downloadUrl;
    } catch {
      // Sem URL o alerta continua visível, apenas sem abrir o arquivo.
      return '';
    }
  }
}
