/**
 * Tipos e textos dos alertas da tela inicial. As regras ficam no backend
 * (GET /companies/:companyId/dashboard); aqui só a apresentação.
 */
export type DashboardAlertSeverity = 'danger' | 'warning' | 'info';

export type DashboardAlert =
  | {
      type: 'EXPIRED_PRODUCTS';
      severity: 'danger';
      itemsCount: number;
      productNames: string[];
    }
  | {
      type: 'EXPIRING_PRODUCTS';
      severity: 'danger';
      itemsCount: number;
      productNames: string[];
      withinDays: number;
    }
  | {
      type: 'OVERDUE_TRAINING';
      severity: 'warning';
      trainingId: string;
      title: string;
      scheduledDate: string;
      participantsCount: number;
    }
  | {
      type: 'MONTHLY_REPORT_AVAILABLE';
      severity: 'info';
      reportId: string;
      name: string;
      createdAt: string;
      downloadUrl: string;
    };

export type OwnerDashboard = {
  company: {
    id: string;
    name: string;
    address: string | null;
    lastVisitAt: string | null;
  };
  alerts: DashboardAlert[];
};

const MONTHS_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const SAO_PAULO_UTC_OFFSET_HOURS = -3;

function plural(count: number, singular: string, pluralForm: string): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

/** "Peito de frango", "Peito de frango e Iogurte" ou "Peito de frango, Iogurte e mais 2". */
export function formatProductNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  if (names.length === 2) return `${names[0]} e ${names[1]}`;
  return `${names[0]}, ${names[1]} e mais ${names.length - 2}`;
}

export function describeDashboardAlert(alert: DashboardAlert): { title: string; subtitle: string } {
  switch (alert.type) {
    case 'EXPIRED_PRODUCTS':
      return {
        title: 'Produtos vencidos',
        subtitle: `${plural(alert.itemsCount, 'item', 'itens')} · ${formatProductNames(alert.productNames)}`,
      };
    case 'EXPIRING_PRODUCTS':
      return {
        title: 'Produtos próximos do vencimento',
        subtitle: `${plural(alert.itemsCount, 'item', 'itens')} · ${formatProductNames(alert.productNames)}`,
      };
    case 'OVERDUE_TRAINING':
      return {
        title: 'Treinamento atrasado',
        subtitle: alert.participantsCount > 0
          ? `${plural(alert.participantsCount, 'participante', 'participantes')} · ${alert.title}`
          : alert.title,
      };
    case 'MONTHLY_REPORT_AVAILABLE':
      return { title: 'Relatório mensal disponível', subtitle: alert.name };
  }
}

function dateInSaoPaulo(date: Date): { day: number; month: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Sao_Paulo',
      month: 'numeric',
      day: 'numeric',
    }).formatToParts(date);
    const day = Number(parts.find((part) => part.type === 'day')?.value);
    const month = Number(parts.find((part) => part.type === 'month')?.value);
    if (day >= 1 && month >= 1 && month <= 12) return { day, month };
  } catch {}

  const shifted = new Date(date.getTime() + SAO_PAULO_UTC_OFFSET_HOURS * 3600 * 1000);
  return { day: shifted.getUTCDate(), month: shifted.getUTCMonth() + 1 };
}

/** "28 ago", no fuso de São Paulo. */
export function formatShortDate(isoDate: string): string {
  const { day, month } = dateInSaoPaulo(new Date(isoDate));
  return `${day} ${MONTHS_SHORT[month - 1]}`;
}

/** Linha abaixo do nome da empresa: "Quixadá · Última visita: 28 ago". */
export function describeCompanySubtitle(company: OwnerDashboard['company']): string {
  const visit = company.lastVisitAt
    ? `Última visita: ${formatShortDate(company.lastVisitAt)}`
    : 'Nenhuma visita registrada';
  const address = company.address?.trim();
  return address ? `${address} · ${visit}` : visit;
}
