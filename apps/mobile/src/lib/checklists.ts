import { httpClient, toApiError } from './http-client';

export type ChecklistAnswerType = 'COMPLIANT' | 'NON_COMPLIANT' | 'NOT_APPLICABLE';

export type ChecklistHistoryItem = {
  id: string;
  createdAt: string;
  categoriesCount: number;
};

export type ChecklistItemDetail = {
  id: string;
  statement: string;
  answer: {
    type: ChecklistAnswerType;
    notes: string | null;
    photo: { id: string; mimetype: string; size: number; downloadUrl: string } | null;
  };
};

export type ChecklistCategoryDetail = {
  id: string;
  name: string;
  notes: string | null;
  items: ChecklistItemDetail[];
};

export type ChecklistDetail = {
  id: string;
  createdAt: string;
  categories: ChecklistCategoryDetail[];
};

export type ChecklistTemplateItem = {
  id: string;
  statement: string;
};

export type ChecklistTemplateCategory = {
  id: string;
  name: string;
  items: ChecklistTemplateItem[];
};

export type ChecklistTemplate = {
  companyName: string;
  categories: ChecklistTemplateCategory[];
};

export type ChecklistPhoto = {
  uri: string;
  name: string;
  mimeType: string;
  file?: Blob;
};

export type ChecklistAnswerPayload = {
  itemId: string;
  type: ChecklistAnswerType;
  notes?: string;
  photo?: ChecklistPhoto;
};

export async function listChecklists(companyId: string): Promise<ChecklistHistoryItem[]> {
  try {
    const response = await httpClient.get<ChecklistHistoryItem[]>(
      `/companies/${companyId}/checklists`,
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar o histórico de checklists.');
  }
}

export async function getChecklist(
  companyId: string,
  checklistId: string,
): Promise<ChecklistDetail> {
  try {
    const response = await httpClient.get<ChecklistDetail>(
      `/companies/${companyId}/checklists/${checklistId}`,
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar o checklist.');
  }
}

export async function getChecklistTemplate(companyId: string): Promise<ChecklistTemplate> {
  try {
    const response = await httpClient.get<ChecklistTemplate>(
      `/companies/${companyId}/checklists/template`,
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar as categorias do checklist.');
  }
}

export async function createChecklist(
  companyId: string,
  answers: ChecklistAnswerPayload[],
): Promise<void> {
  try {
    const photos: ChecklistPhoto[] = [];
    const formData = new FormData();

    const serializedAnswers = answers.map((answer) => {
      const notes = answer.notes?.trim();
      const photoIndex = answer.photo ? photos.push(answer.photo) - 1 : undefined;

      return {
        itemId: answer.itemId,
        type: answer.type,
        ...(notes ? { notes } : {}),
        ...(photoIndex === undefined ? {} : { photoIndex }),
      };
    });

    formData.append('answers', JSON.stringify(serializedAnswers));

    photos.forEach((photo) => {
      if (photo.file) {
        formData.append('photos', photo.file, photo.name);
      } else {
        formData.append('photos', {
          uri: photo.uri,
          name: photo.name,
          type: photo.mimeType,
        } as unknown as Blob);
      }
    });

    await httpClient.post(`/companies/${companyId}/checklists`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  } catch (error) {
    throw toApiError(error, 'Não foi possível salvar o checklist. Tente novamente.');
  }
}

export function formatChecklistDate(isoDate: string): string {
  const date = new Date(isoDate);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = String(date.getFullYear()).slice(-2);

  return `${day}/${month}/${year}`;
}

export function calculateConformity(answers: ChecklistAnswerType[]): number | null {
  const counted = answers.filter((type) => type !== 'NOT_APPLICABLE');

  if (counted.length === 0) {
    return null;
  }

  const compliant = counted.filter((type) => type === 'COMPLIANT').length;

  return Math.round((compliant / counted.length) * 100);
}
