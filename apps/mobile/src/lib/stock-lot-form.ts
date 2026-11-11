import { isValidDateOnly } from './training-form';

export const MAX_VALIDITY_DAYS = 3650;

export function validateStockLotQuantity(value: string): string | undefined {
  const normalized = value.trim().replace(',', '.');

  if (!normalized) {
    return 'Informe a quantidade do lote.';
  }

  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) {
    return 'Informe uma quantidade positiva com até duas casas decimais.';
  }

  if (Number(normalized) <= 0) {
    return 'A quantidade deve ser maior que zero.';
  }

  return undefined;
}

export function parseStockLotQuantity(value: string): number {
  return Number(value.trim().replace(',', '.'));
}

export function validateStockLotDate(value: string | null): string | undefined {
  if (!value || !isValidDateOnly(value)) {
    return 'Selecione uma validade válida.';
  }

  return undefined;
}

export function validateOptionalValidityDays(
  value: string,
  label: string,
): string | undefined {
  const normalized = value.trim();

  if (!normalized) return undefined;

  if (!/^\d+$/.test(normalized) || Number(normalized) < 1) {
    return `${label} deve ser um número inteiro maior que zero.`;
  }

  if (Number(normalized) > MAX_VALIDITY_DAYS) {
    return `${label} não pode exceder ${MAX_VALIDITY_DAYS} dias.`;
  }

  return undefined;
}
