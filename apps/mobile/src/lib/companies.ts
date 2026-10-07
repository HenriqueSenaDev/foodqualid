import { onlyDigits } from './cnpj';
import { httpClient, toApiError } from './http-client';

export type CreateCompanyPayload = {
  name: string;
  cnpj: string;
  address?: string;
  ownerName: string;
  ownerEmail: string;
};

export type Company = {
  id: string;
  name: string;
  cnpj: string;
  address: string | null;
  ownerId: string;
  createdAt: string;
};

export async function createCompany(payload: CreateCompanyPayload): Promise<Company> {
  const address = payload.address?.trim();

  try {
    const response = await httpClient.post<Company>('/companies', {
      name: payload.name.trim(),
      cnpj: onlyDigits(payload.cnpj),
      ...(address ? { address } : {}),
      ownerName: payload.ownerName.trim(),
      ownerEmail: payload.ownerEmail.trim(),
    });

    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível cadastrar a empresa. Tente novamente.');
  }
}

export type CompanyListItem = {
  id: string;
  name: string;
  cnpj: string;
  address: string | null;
  archivedAt: string | null;
  ownerName: string;
  ownerEmail: string;
};

export type UpdateCompanyPayload = {
  name: string;
  cnpj: string;
  address?: string;
  ownerName: string;
  ownerEmail: string;
};

export async function updateCompany(
  companyId: string,
  payload: UpdateCompanyPayload,
): Promise<CompanyListItem> {
  const address = payload.address?.trim();

  try {
    const response = await httpClient.patch<CompanyListItem>(`/companies/${companyId}`, {
      name: payload.name.trim(),
      cnpj: onlyDigits(payload.cnpj),
      ...(address !== undefined ? { address } : {}),
      ownerName: payload.ownerName.trim(),
      ownerEmail: payload.ownerEmail.trim(),
    });

    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível atualizar a empresa. Tente novamente.');
  }
}

export async function listCompanies(archived = false): Promise<CompanyListItem[]> {
  try {
    const response = await httpClient.get<CompanyListItem[]>('/companies', {
      params: archived ? { archived: true } : undefined,
    });
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar as empresas. Tente novamente.');
  }
}

export async function archiveCompany(companyId: string): Promise<void> {
  try {
    await httpClient.patch(`/companies/${companyId}/archive`);
  } catch (error) {
    throw toApiError(error, 'Não foi possível arquivar a empresa. Tente novamente.');
  }
}

export async function unarchiveCompany(companyId: string): Promise<void> {
  try {
    await httpClient.patch(`/companies/${companyId}/unarchive`);
  } catch (error) {
    throw toApiError(error, 'Não foi possível reativar a empresa. Tente novamente.');
  }
}
