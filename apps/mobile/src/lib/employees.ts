import { httpClient, toApiError } from './http-client';

export type CreateEmployeePayload = { name: string; email: string };
export type Employee = CreateEmployeePayload & {
  id: string;
  companyId: string;
  createdAt: string;
};

export async function createEmployee(
  payload: CreateEmployeePayload,
): Promise<Employee> {
  try {
    const { data } = await httpClient.post<Employee>('/employees', {
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
    });
    return data;
  } catch (error) {
    throw toApiError(
      error,
      'Não foi possível cadastrar o funcionário. Tente novamente.',
    );
  }
}
