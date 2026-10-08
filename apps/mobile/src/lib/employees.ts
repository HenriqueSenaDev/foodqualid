import { httpClient, toApiError } from './http-client';

export type CreateEmployeePayload = {
  name: string;
  email: string;
  jobTitle: string;
};
export type Employee = Omit<CreateEmployeePayload, 'jobTitle'> & {
  jobTitle: string | null;
  id: string;
  companyId: string;
  createdAt: string;
};
export type EmployeeList = {
  company: { id: string; name: string };
  canManage: boolean;
  employees: Employee[];
};

const normalize = (payload: CreateEmployeePayload) => ({
  name: payload.name.trim(),
  email: payload.email.trim().toLowerCase(),
  jobTitle: payload.jobTitle.trim(),
});

export async function createEmployee(
  payload: CreateEmployeePayload,
  companyId?: string,
): Promise<Employee> {
  try {
    const { data } = await httpClient.post<Employee>('/employees', {
      ...normalize(payload),
      ...(companyId ? { companyId } : {}),
    });
    return data;
  } catch (error) {
    throw toApiError(
      error,
      'Não foi possível cadastrar o funcionário. Tente novamente.',
    );
  }
}

export async function listEmployees(companyId?: string): Promise<EmployeeList> {
  try {
    const { data } = await httpClient.get<EmployeeList>('/employees', {
      params: companyId ? { companyId } : undefined,
    });
    return data;
  } catch (error) {
    throw toApiError(
      error,
      'Não foi possível carregar os funcionários. Tente novamente.',
    );
  }
}

export async function updateEmployee(
  id: string,
  payload: CreateEmployeePayload,
): Promise<Employee> {
  try {
    const { data } = await httpClient.put<Employee>(
      `/employees/${id}`,
      normalize(payload),
    );
    return data;
  } catch (error) {
    throw toApiError(
      error,
      'Não foi possível salvar o funcionário. Tente novamente.',
    );
  }
}

export async function deleteEmployee(id: string): Promise<void> {
  try {
    await httpClient.delete(`/employees/${id}`);
  } catch (error) {
    throw toApiError(
      error,
      'Não foi possível excluir o funcionário. Tente novamente.',
    );
  }
}
