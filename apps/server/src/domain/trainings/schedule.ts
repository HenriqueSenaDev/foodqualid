import { TrainingStatus } from '@prisma/client';

export const TRAINING_TIME_ZONE = 'America/Sao_Paulo';

export type TrainingDisplayStatus = 'SCHEDULED' | 'OVERDUE' | 'COMPLETED';

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const saoPauloDateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: TRAINING_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function isValidDateOnly(value: unknown): value is string {
  if (typeof value !== 'string') {
    return false;
  }

  const match = DATE_ONLY_PATTERN.exec(value);

  if (!match) {
    return false;
  }

  const [, year, month, day] = match.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function todayInSaoPaulo(now: Date = new Date()): string {
  return saoPauloDateFormat.format(now);
}

export function toDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function fromDateOnly(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function getDisplayStatus(
  status: TrainingStatus,
  scheduledDate: string,
  today: string = todayInSaoPaulo(),
): TrainingDisplayStatus {
  if (status === TrainingStatus.COMPLETED) {
    return 'COMPLETED';
  }

  return today > scheduledDate ? 'OVERDUE' : 'SCHEDULED';
}
