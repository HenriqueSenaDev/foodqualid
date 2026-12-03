import { httpClient, toApiError } from "./http-client";

export type CompanyAlert =
  | {
      type: "PRODUCTS";
      severity: "danger";
      expiredCount: number;
      expiringCount: number;
      productNames: string[];
      withinDays: number;
    }
  | {
      type: "OVERDUE_TRAINING";
      severity: "warning";
      trainingId: string;
      title: string;
      scheduledDate: string;
    }
  | {
      type: "OVERDUE_MONTHLY_REPORT";
      severity: "warning";
      lastReportName: string;
      lastReportMonth: string;
      missingMonths: number;
    };

export type CompanyAlerts = {
  company: { id: string; name: string; address: string | null };
  alerts: CompanyAlert[];
};
export type AlertsResponse = {
  companies: CompanyAlerts[];
  totalAlerts: number;
  employee: {
    fullName: string;
    jobTitle: string | null;
    companyId: string | null;
  } | null;
};

export async function getCompanyAlerts(
  companyId?: string,
): Promise<AlertsResponse> {
  try {
    const response = await httpClient.get<AlertsResponse>(
      companyId ? `/alerts/companies/${companyId}` : "/alerts",
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, "Não foi possível carregar os alertas.");
  }
}

export function describeCompanyAlert(alert: CompanyAlert) {
  switch (alert.type) {
    case "PRODUCTS":
      return {
        title: "Produtos vencidos e próximos do vencimento",
        subtitle: `${alert.expiredCount} vencidos · ${alert.expiringCount} vencem em até ${alert.withinDays} dias · ${alert.productNames.join(", ")}`,
      };
    case "OVERDUE_TRAINING":
      return {
        title: "Treinamento atrasado",
        subtitle: `${alert.title} · ${alert.scheduledDate.split("-").reverse().join("/")}`,
      };
    case "OVERDUE_MONTHLY_REPORT":
      return {
        title: "Relatório mensal atrasado",
        subtitle: `Último relatório: ${alert.lastReportName} · ${alert.lastReportMonth.split("-").reverse().join("/")} · ${alert.missingMonths} mês(es) sem relatório`,
      };
  }
}
