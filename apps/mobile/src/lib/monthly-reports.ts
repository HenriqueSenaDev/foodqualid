import { httpClient, toApiError } from './http-client';

export type MonthlyReportStatus = 'SATISFACTORY' | 'WARNING' | 'POOR';

export interface MonthlyReportFile {
  id: string;
  size: number;
  mimetype: string;
  /** URL assinada do PDF; `null` quando o arquivo não está disponível no storage. */
  downloadUrl: string | null;
}

export interface MonthlyReportListItem {
  id: string;
  name: string;
  status: MonthlyReportStatus;
  /** Data de envio do relatório. */
  createdAt: string;
  /** `null` quando o arquivo armazenado foi excluído. */
  file: MonthlyReportFile | null;
}

export interface MonthlyReportDetails extends MonthlyReportListItem {
  companyId: string;
  companyName: string;
}

export interface ListMonthlyReportsResponse {
  companyName: string;
  reports: MonthlyReportListItem[];
}

export interface SelectedReportFile {
  uri: string;
  name: string;
  size?: number;
  mimeType?: string;
  file?: File | Blob;
}

export interface CreateMonthlyReportPayload {
  name: string;
  status: MonthlyReportStatus;
  file: SelectedReportFile;
}

export async function listMonthlyReports(
  companyId: string,
): Promise<ListMonthlyReportsResponse> {
  try {
    const response = await httpClient.get<ListMonthlyReportsResponse>(
      `/companies/${companyId}/monthly-reports`,
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar os relatórios.');
  }
}

export async function getMonthlyReport(
  companyId: string,
  reportId: string,
): Promise<MonthlyReportDetails> {
  try {
    const response = await httpClient.get<MonthlyReportDetails>(
      `/companies/${companyId}/monthly-reports/${reportId}`,
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar o relatório.');
  }
}

export async function createMonthlyReport(
  companyId: string,
  payload: CreateMonthlyReportPayload,
): Promise<MonthlyReportListItem> {
  try {
    const formData = new FormData();
    formData.append('name', payload.name);
    formData.append('status', payload.status);

    if (payload.file.file) {
      formData.append('file', payload.file.file, payload.file.name);
    } else {
      formData.append('file', {
        uri: payload.file.uri,
        name: payload.file.name,
        type: payload.file.mimeType || 'application/pdf',
      } as any);
    }

    const response = await httpClient.post<MonthlyReportListItem>(
      `/companies/${companyId}/monthly-reports`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      },
    );

    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível enviar o relatório.');
  }
}

export async function deleteMonthlyReport(
  companyId: string,
  reportId: string,
): Promise<void> {
  try {
    await httpClient.delete(`/companies/${companyId}/monthly-reports/${reportId}`);
  } catch (error) {
    throw toApiError(error, 'Não foi possível excluir o relatório. Tente novamente.');
  }
}