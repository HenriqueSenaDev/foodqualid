import { httpClient, toApiError } from './http-client';
import {
  normalizeSpaces,
  TRAINING_STATUS_COLORS,
  TRAINING_STATUS_LABELS,
} from './training-form';

export type TrainingStatus = 'SCHEDULED' | 'COMPLETED';
export type TrainingDisplayStatus = 'SCHEDULED' | 'OVERDUE' | 'COMPLETED';

export const TRAINING_STATUS_BADGES: Record<
  TrainingDisplayStatus,
  { label: string; backgroundColor: string; textColor: string }
> = {
  SCHEDULED: {
    label: TRAINING_STATUS_LABELS.SCHEDULED,
    backgroundColor: TRAINING_STATUS_COLORS.SCHEDULED,
    textColor: '#123B35',
  },
  OVERDUE: {
    label: TRAINING_STATUS_LABELS.OVERDUE,
    backgroundColor: TRAINING_STATUS_COLORS.OVERDUE,
    textColor: '#FFFFFF',
  },
  COMPLETED: {
    label: TRAINING_STATUS_LABELS.COMPLETED,
    backgroundColor: TRAINING_STATUS_COLORS.COMPLETED,
    textColor: '#123B35',
  },
};

export interface TrainingListItem {
  id: string;
  title: string;
  scheduledDate: string;
  realizedDate: string | null;
  status: TrainingStatus;
  displayStatus: TrainingDisplayStatus;
  participantsCount: number;
  hasMaterial: boolean;
}

export interface ListTrainingsResponse {
  companyName: string;
  canManage?: boolean;
  userRole?: 'CONSULTANT' | 'OWNER' | 'EMPLOYEE';
  trainings: TrainingListItem[];
}

export interface TrainingMaterial {
  id: string;
  size: number;
  mimetype: string;
  downloadUrl: string;
}

export interface TrainingParticipant {
  employeeId: string;
  name: string;
  jobTitle: string | null;
  comment: string | null;
}

export interface TrainingDetails {
  id: string;
  title: string;
  scheduledDate: string;
  realizedDate: string | null;
  status: TrainingStatus;
  displayStatus: TrainingDisplayStatus;
  companyId: string;
  companyName: string;
  canManage?: boolean;
  userRole?: 'CONSULTANT' | 'OWNER' | 'EMPLOYEE';
  material: TrainingMaterial | null;
  participants: TrainingParticipant[];
}

export interface SelectedTrainingFile {
  uri: string;
  name: string;
  size?: number;
  mimeType?: string;
  file?: File | Blob;
}

export interface CreateTrainingPayload {
  title: string;
  scheduledDate: string;
  file?: SelectedTrainingFile | null;
}

export interface UpdateTrainingPayload {
  title: string;
  scheduledDate: string;
  realized: boolean;
  participants: { employeeId: string; comment: string }[];
  file?: SelectedTrainingFile | null;
  removeMaterial?: boolean;
}

function appendFile(formData: FormData, file: SelectedTrainingFile): void {
  if (file.file) {
    formData.append('file', file.file, file.name);
    return;
  }

  formData.append('file', {
    uri: file.uri,
    name: file.name,
    type: file.mimeType || 'application/pdf',
  } as any);
}

const multipart = { headers: { 'Content-Type': 'multipart/form-data' } };

export async function listUserTrainingCompanies(): Promise<
  { id: string; name: string }[]
> {
  try {
    const { data } = await httpClient.get<{ id: string; name: string }[]>(
      '/trainings/companies',
    );
    return data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar a empresa.');
  }
}

export async function listTrainings(companyId: string): Promise<ListTrainingsResponse> {
  try {
    const { data } = await httpClient.get<ListTrainingsResponse>(
      `/companies/${companyId}/trainings`,
    );
    return data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar os treinamentos.');
  }
}

export async function getTraining(
  companyId: string,
  trainingId: string,
): Promise<TrainingDetails> {
  try {
    const { data } = await httpClient.get<TrainingDetails>(
      `/companies/${companyId}/trainings/${trainingId}`,
    );
    return data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar o treinamento.');
  }
}

export async function createTraining(
  companyId: string,
  payload: CreateTrainingPayload,
): Promise<TrainingDetails> {
  try {
    const formData = new FormData();
    formData.append('title', normalizeSpaces(payload.title));
    formData.append('scheduledDate', payload.scheduledDate);

    if (payload.file) {
      appendFile(formData, payload.file);
    }

    const { data } = await httpClient.post<TrainingDetails>(
      `/companies/${companyId}/trainings`,
      formData,
      multipart,
    );
    return data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível agendar o treinamento.');
  }
}

export async function updateTraining(
  companyId: string,
  trainingId: string,
  payload: UpdateTrainingPayload,
): Promise<TrainingDetails> {
  try {
    const formData = new FormData();
    formData.append('title', normalizeSpaces(payload.title));
    formData.append('scheduledDate', payload.scheduledDate);
    formData.append('realized', String(payload.realized));

    if (payload.realized) {
      formData.append(
        'participants',
        JSON.stringify(
          payload.participants.map((participant) => ({
            employeeId: participant.employeeId,
            comment: normalizeSpaces(participant.comment),
          })),
        ),
      );
    }

    if (payload.file) {
      appendFile(formData, payload.file);
    } else if (payload.removeMaterial) {
      formData.append('removeMaterial', 'true');
    }

    const { data } = await httpClient.patch<TrainingDetails>(
      `/companies/${companyId}/trainings/${trainingId}`,
      formData,
      multipart,
    );
    return data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível salvar o treinamento.');
  }
}

export async function deleteTraining(companyId: string, trainingId: string): Promise<void> {
  try {
    await httpClient.delete(`/companies/${companyId}/trainings/${trainingId}`);
  } catch (error) {
    throw toApiError(error, 'Não foi possível excluir o treinamento.');
  }
}
