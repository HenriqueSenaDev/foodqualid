import { OwnerDashboard } from './dashboard-alerts';
import { httpClient, toApiError } from './http-client';

export async function getOwnerDashboard(companyId: string): Promise<OwnerDashboard> {
  try {
    const response = await httpClient.get<OwnerDashboard>(`/companies/${companyId}/dashboard`);
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar os alertas da empresa.');
  }
}
