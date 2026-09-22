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
  address: string | null;
};

export async function listCompanies(): Promise<CompanyListItem[]> {
  try {
    const response = await httpClient.get<CompanyListItem[]>('/companies');
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar as empresas. Tente novamente.');
  }
}
