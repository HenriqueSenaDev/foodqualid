import { Transform } from 'class-transformer';
import { ValidateBy } from 'class-validator';
import { isValidDateOnly } from './schedule';

export const TITLE_MIN_LENGTH = 3;
export const TITLE_MAX_LENGTH = 100;
export const COMMENT_MAX_LENGTH = 255;

export function normalizeSpaces(value: unknown): unknown {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value;
}

export function parseBoolean(value: unknown): unknown {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return value;
}

export const NormalizeSpaces = () =>
  Transform(({ value }) => normalizeSpaces(value));

export const ParseBoolean = () => Transform(({ value }) => parseBoolean(value));

export const IsDateOnly = (message: string) =>
  ValidateBy({
    name: 'isDateOnly',
    validator: {
      validate: (value) => isValidDateOnly(value),
      defaultMessage: () => message,
    },
  });
