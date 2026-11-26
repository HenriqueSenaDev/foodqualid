import { httpClient, toApiError } from './http-client';

export type ChecklistCategoryListItem = {
  id: string;
  name: string;
  notes: string | null;
  itemsCount: number;
  createdAt: string;
};

export type ListChecklistCategoriesResponse = {
  companyName: string;
  categories: ChecklistCategoryListItem[];
};

export type CreateChecklistCategoryPayload = {
  name: string;
  notes?: string;
  items: Array<{ statement: string }>;
};

export type ChecklistCategoryItem = {
  id: string;
  statement: string;
};

export type CreatedChecklistCategory = {
  id: string;
  name: string;
  notes: string | null;
  companyId: string;
  items: ChecklistCategoryItem[];
  createdAt: string;
};

export type ChecklistCategoryDetail = {
  id: string;
  name: string;
  notes: string | null;
  createdAt: string;
  items: Array<{ id: string; statement: string }>;
};

export type UpdateChecklistCategoryPayload = {
  name: string;
  notes?: string;
  items: Array<{ id?: string; statement: string }>;
};

export async function listChecklistCategories(
  companyId: string,
): Promise<ListChecklistCategoriesResponse> {
  try {
    const response = await httpClient.get<ListChecklistCategoriesResponse>(
      `/companies/${companyId}/checklist-categories`,
    );
    return response.data;
  } catch (error) {
    throw toApiError(
      error,
      'Não foi possível carregar as categorias de checklist.',
    );
  }
}

export async function createChecklistCategory(
  companyId: string,
  payload: CreateChecklistCategoryPayload,
): Promise<CreatedChecklistCategory> {
  try {
    const response = await httpClient.post<CreatedChecklistCategory>(
      `/companies/${companyId}/checklist-categories`,
      {
        name: payload.name.trim(),
        ...(payload.notes?.trim() ? { notes: payload.notes.trim() } : {}),
        items: payload.items.map((i) => ({ statement: i.statement.trim() })),
      },
    );
    return response.data;
  } catch (error) {
    throw toApiError(
      error,
      'Não foi possível cadastrar a categoria de checklist.',
    );
  }
}

export async function getChecklistCategory(
  companyId: string,
  categoryId: string,
): Promise<ChecklistCategoryDetail> {
  try {
    const response = await httpClient.get<ChecklistCategoryDetail>(
      `/companies/${companyId}/checklist-categories/${categoryId}`,
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar a categoria.');
  }
}

export async function updateChecklistCategory(
  companyId: string,
  categoryId: string,
  payload: UpdateChecklistCategoryPayload,
): Promise<ChecklistCategoryDetail> {
  try {
    const response = await httpClient.patch<ChecklistCategoryDetail>(
      `/companies/${companyId}/checklist-categories/${categoryId}`,
      {
        name: payload.name.trim(),
        ...(payload.notes !== undefined ? { notes: payload.notes.trim() } : {}),
        items: payload.items.map((item) => ({
          ...(item.id ? { id: item.id } : {}),
          statement: item.statement.trim(),
        })),
      },
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível atualizar a categoria.');
  }
}

export async function deleteChecklistCategory(
  companyId: string,
  categoryId: string,
): Promise<void> {
  try {
    await httpClient.delete(
      `/companies/${companyId}/checklist-categories/${categoryId}`,
    );
  } catch (error) {
    throw toApiError(error, 'Não foi possível excluir a categoria.');
  }
}
