import { TrainingStatus } from '@prisma/client';
import { getDisplayStatus } from '../trainings/schedule';

/**
 * Regras dos alertas da empresa, independentes de perfil.
 *
 * - Estoque: lotes e porções com saldo; o vencimento considerado é o do lote,
 *   o mesmo exibido na tela de estoque. "Próximo do vencimento" vai de hoje
 *   até EXPIRING_SOON_DAYS dias (faixa crítica da tela de estoque).
 * - Treinamento atrasado: agendado e não concluído com data anterior a hoje,
 *   a mesma regra do status "Atrasado" da tela de treinamentos.
 * - Relatório mensal disponível: relatório enviado nos últimos
 *   MONTHLY_REPORT_AVAILABLE_DAYS dias.
 *
 * Datas são comparadas como dia (AAAA-MM-DD) no fuso de São Paulo.
 */
export const EXPIRING_SOON_DAYS = 7;
export const MONTHLY_REPORT_AVAILABLE_DAYS = 30;

export type DashboardAlertSeverity = 'danger' | 'warning' | 'info';

export type ExpiredProductsAlert = {
  type: 'EXPIRED_PRODUCTS';
  severity: 'danger';
  itemsCount: number;
  productNames: string[];
};

export type ExpiringProductsAlert = {
  type: 'EXPIRING_PRODUCTS';
  severity: 'danger';
  itemsCount: number;
  productNames: string[];
  withinDays: number;
};

export type OverdueTrainingAlert = {
  type: 'OVERDUE_TRAINING';
  severity: 'warning';
  trainingId: string;
  title: string;
  scheduledDate: string;
  participantsCount: number;
};

export type MonthlyReportAvailableAlert = {
  type: 'MONTHLY_REPORT_AVAILABLE';
  severity: 'info';
  reportId: string;
  name: string;
  createdAt: Date;
  downloadUrl: string;
};

export type DashboardAlert =
  | ExpiredProductsAlert
  | ExpiringProductsAlert
  | OverdueTrainingAlert
  | MonthlyReportAvailableAlert;

export type StockItemForAlert = {
  productName: string;
  /** Vencimento do lote no formato AAAA-MM-DD. */
  expirationDate: string;
};

export type TrainingForAlert = {
  id: string;
  title: string;
  status: TrainingStatus;
  /** Data agendada no formato AAAA-MM-DD. */
  scheduledDate: string;
};

export type MonthlyReportForAlert = {
  id: string;
  name: string;
  createdAt: Date;
};

export function addDays(dateOnly: string, days: number): string {
  const date = new Date(`${dateOnly}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function distinctNames(items: StockItemForAlert[]): string[] {
  return [...new Set(items.map((item) => item.productName))];
}

export function buildStockAlerts(
  items: StockItemForAlert[],
  today: string,
): (ExpiredProductsAlert | ExpiringProductsAlert)[] {
  const limit = addDays(today, EXPIRING_SOON_DAYS);
  const sorted = [...items].sort((a, b) =>
    a.expirationDate.localeCompare(b.expirationDate),
  );
  const expired = sorted.filter((item) => item.expirationDate < today);
  const expiring = sorted.filter(
    (item) => item.expirationDate >= today && item.expirationDate <= limit,
  );
  const alerts: (ExpiredProductsAlert | ExpiringProductsAlert)[] = [];

  if (expired.length > 0) {
    alerts.push({
      type: 'EXPIRED_PRODUCTS',
      severity: 'danger',
      itemsCount: expired.length,
      productNames: distinctNames(expired),
    });
  }

  if (expiring.length > 0) {
    alerts.push({
      type: 'EXPIRING_PRODUCTS',
      severity: 'danger',
      itemsCount: expiring.length,
      productNames: distinctNames(expiring),
      withinDays: EXPIRING_SOON_DAYS,
    });
  }

  return alerts;
}

export function buildOverdueTrainingAlerts(
  trainings: TrainingForAlert[],
  participantsCount: number,
  today: string,
): OverdueTrainingAlert[] {
  return trainings
    .filter(
      (training) =>
        getDisplayStatus(training.status, training.scheduledDate, today) ===
        'OVERDUE',
    )
    .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))
    .map((training) => ({
      type: 'OVERDUE_TRAINING',
      severity: 'warning',
      trainingId: training.id,
      title: training.title,
      scheduledDate: training.scheduledDate,
      participantsCount,
    }));
}

export function monthlyReportWindowStart(now: Date): Date {
  return new Date(now.getTime() - MONTHLY_REPORT_AVAILABLE_DAYS * 24 * 60 * 60 * 1000);
}

export function buildMonthlyReportAlert(
  report: MonthlyReportForAlert | null,
  downloadUrl: string,
  now: Date,
): MonthlyReportAvailableAlert | null {
  if (!report || report.createdAt < monthlyReportWindowStart(now)) {
    return null;
  }

  return {
    type: 'MONTHLY_REPORT_AVAILABLE',
    severity: 'info',
    reportId: report.id,
    name: report.name,
    createdAt: report.createdAt,
    downloadUrl,
  };
}
