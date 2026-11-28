import type { MonthlyReportListItem } from './monthly-reports';

export type MonthlyReportViewerRole = 'CONSULTANT' | 'OWNER';

export interface MonthlyReportScreenMode {
  role: MonthlyReportViewerRole;
  isReadOnly: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  emptyMessage: string;
}

/**
 * Define o que a tela de relatórios exibe para cada perfil.
 * O Proprietário vê a tela em modo somente leitura; a autorização real
 * continua sendo garantida pela API.
 */
export function getMonthlyReportScreenMode(
  role: string | undefined,
): MonthlyReportScreenMode {
  if (role === 'OWNER') {
    return {
      role: 'OWNER',
      isReadOnly: true,
      canCreate: false,
      canEdit: false,
      canDelete: false,
      emptyMessage: 'Nenhum relatório disponível.',
    };
  }

  return {
    role: 'CONSULTANT',
    isReadOnly: false,
    canCreate: true,
    // Edição ainda não existe no fluxo de relatórios; só a Consultora exclui.
    canEdit: false,
    canDelete: true,
    emptyMessage: 'Nenhum relatório enviado.',
  };
}

export const REPORT_FILE_UNAVAILABLE_LABEL = 'Arquivo indisponível';
export const REPORT_CREATED_MESSAGE = 'Novo relatório enviado com sucesso!';

export function getReportDownloadedMessage(reportName: string): string {
  const name = reportName.trim();
  return name ? `${name} baixado com sucesso!` : 'Relatório baixado com sucesso!';
}

export type MonthlyReportFileAction =
  | { type: 'open'; url: string }
  | { type: 'unavailable'; message: string };

export function getMonthlyReportFileAction(
  report: Pick<MonthlyReportListItem, 'file'>,
): MonthlyReportFileAction {
  if (!report.file) {
    return {
      type: 'unavailable',
      message: 'O arquivo deste relatório foi removido.',
    };
  }

  const url = report.file.downloadUrl?.trim();
  if (!url) {
    return {
      type: 'unavailable',
      message: 'O arquivo deste relatório não está disponível no momento.',
    };
  }

  return { type: 'open', url };
}

export function formatReportFileSize(bytes: number | null | undefined): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) {
    return '';
  }
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function formatReportDate(dateString: string): string {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const day = date.toLocaleDateString('pt-BR', { day: '2-digit' });
  const month = date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
  const year = date.toLocaleDateString('pt-BR', { year: 'numeric' });
  return `${day} ${month} ${year}`;
}

export function describeReportFile(report: Pick<MonthlyReportListItem, 'createdAt' | 'file'>): string {
  const sentAt = formatReportDate(report.createdAt);
  const parts = [sentAt ? `Enviado em ${sentAt}` : 'Data de envio indisponível'];
  const size = formatReportFileSize(report.file?.size);
  if (size) {
    parts.push(size);
  }
  return parts.join(' · ');
}

export type MonthlyReportsErrorKind = 'access-denied' | 'generic';

/** 403/404 indicam empresa sem permissão ou inexistente: tentar de novo não resolve. */
export function getMonthlyReportsErrorKind(status: number | undefined): MonthlyReportsErrorKind {
  return status === 403 || status === 404 ? 'access-denied' : 'generic';
}