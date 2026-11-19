export const TRAINING_TIME_ZONE = 'America/Sao_Paulo';
export const TITLE_MIN_LENGTH = 3;
export const TITLE_MAX_LENGTH = 100;
export const COMMENT_MAX_LENGTH = 255;
export const MATERIAL_MAX_SIZE = 100 * 1024 * 1024;

export const TRAINING_STATUS_COLORS = {
  SCHEDULED: '#FFC95A',
  OVERDUE: '#FF765C',
  COMPLETED: '#D8F36B',
} as const;

export const TRAINING_STATUS_LABELS = {
  SCHEDULED: 'Agendado',
  OVERDUE: 'Atrasado',
  COMPLETED: 'Finalizado',
} as const;

const SAO_PAULO_UTC_OFFSET_HOURS = -3;
const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function normalizeSpaces(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export function validateTitle(title: string): string | undefined {
  const normalized = normalizeSpaces(title);

  if (!normalized) {
    return 'Informe o título do treinamento.';
  }

  if (normalized.length < TITLE_MIN_LENGTH || normalized.length > TITLE_MAX_LENGTH) {
    return 'O título deve ter entre 3 e 100 caracteres.';
  }

  return undefined;
}

export function validateComment(comment: string | undefined): string | undefined {
  const normalized = normalizeSpaces(comment ?? '');

  if (!normalized) {
    return 'Informe o comentário do participante.';
  }

  if (normalized.length > COMMENT_MAX_LENGTH) {
    return 'O comentário não pode exceder 255 caracteres.';
  }

  return undefined;
}

export function validateScheduledDate(
  date: string | null,
  today: string,
  options: { allowPast?: boolean } = {},
): string | undefined {
  if (!date || !isValidDateOnly(date)) {
    return 'Selecione a data do treinamento.';
  }

  if (!options.allowPast && date < today) {
    return 'A data do treinamento não pode estar no passado.';
  }

  return undefined;
}

export function validateMaterial(file: {
  name: string;
  mimeType?: string;
  size?: number;
}): string | undefined {
  const isPdf =
    /\.pdf$/i.test(file.name) && (!file.mimeType || file.mimeType === 'application/pdf');

  if (!isPdf) {
    return 'Selecione um arquivo PDF.';
  }

  if (file.size !== undefined && file.size > MATERIAL_MAX_SIZE) {
    return 'O arquivo excede o limite máximo permitido de 100 MB.';
  }

  return undefined;
}

export function isValidDateOnly(value: string): boolean {
  const match = DATE_ONLY_PATTERN.exec(value);

  if (!match) {
    return false;
  }

  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function todayInSaoPaulo(now: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: TRAINING_TIME_ZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);
    const part = (type: string) => parts.find((item) => item.type === type)?.value;
    const value = `${part('year')}-${part('month')}-${part('day')}`;

    if (isValidDateOnly(value)) {
      return value;
    }
  } catch {}

  return new Date(now.getTime() + SAO_PAULO_UTC_OFFSET_HOURS * 3600 * 1000)
    .toISOString()
    .slice(0, 10);
}

export function formatShortTrainingDate(date: string): string {
  const [year, month, day] = date.split('-');

  return `${day}/${month}/${year.slice(2)}`;
}

export function formatTrainingDate(date: string): string {
  const [year, month, day] = date.split('-');

  return `${day}/${month}/${year}`;
}

export function formatParticipants(count: number): string {
  return `${count} ${count === 1 ? 'participante' : 'participantes'}`;
}

export function formatFileSize(bytes?: number): string {
  if (!bytes) {
    return '';
  }

  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
