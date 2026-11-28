const QUANTITY_PATTERN = /^\d+(?:\.\d{1,2})?$/;
const DAY_IN_MS = 86400000;
const SAO_PAULO_TIME_ZONE = 'America/Sao_Paulo';

function toCents(value: number): number {
  return Math.round(value * 100);
}

export function parsePortionQuantity(value: string): number {
  return Number(value.trim().replace(',', '.'));
}

export function validatePortionQuantity(
  value: string,
  availableQuantity: number,
): string | undefined {
  return validateStockQuantity(
    value,
    availableQuantity,
    'Informe a quantidade a porcionar.',
  );
}

export function validateLotExitQuantity(
  value: string,
  availableQuantity: number,
): string | undefined {
  return validateStockQuantity(
    value,
    availableQuantity,
    'Informe a quantidade de saída.',
  );
}

export function validateStockQuantity(
  value: string,
  availableQuantity: number,
  emptyMessage: string,
): string | undefined {
  const normalized = value.trim().replace(',', '.');

  if (!normalized) {
    return emptyMessage;
  }

  if (!QUANTITY_PATTERN.test(normalized)) {
    return 'Informe uma quantidade positiva com até duas casas decimais.';
  }

  const quantity = Number(normalized);

  if (toCents(quantity) <= 0) {
    return 'A quantidade deve ser maior que zero.';
  }

  if (toCents(quantity) > toCents(availableQuantity)) {
    return 'A quantidade informada é maior que a disponível.';
  }

  return undefined;
}

export function remainingAfterPortion(
  availableQuantity: number,
  quantity: number,
): number {
  return (toCents(availableQuantity) - toCents(quantity)) / 100;
}

export function formatStockQuantity(quantity: number, unit: string): string {
  return `${quantity.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} ${unit}`;
}

export function formatValidityDays(days: number | null): string {
  if (days === null) return 'Não informada';
  return `${days} ${days === 1 ? 'dia' : 'dias'}`;
}

export function formatDateOnlyShort(dateOnly: string): string {
  const [year, month, day] = dateOnly.split('-');
  return `${day}/${month}/${year.slice(-2)}`;
}

export function formatTimestampShort(timestamp: string): string {
  const parts = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    timeZone: SAO_PAULO_TIME_ZONE,
  }).formatToParts(new Date(timestamp));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? '';
  return `${part('day')}/${part('month')}/${part('year')}`;
}

export type ExpirationTone = 'critical' | 'warning' | 'safe';

export function describeExpiration(
  expirationDate: string,
  today: string,
): { label: string; tone: ExpirationTone } {
  const days = Math.round(
    (Date.parse(`${expirationDate}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) /
      DAY_IN_MS,
  );
  const label =
    days < 0
      ? `Vencido há ${-days} ${days === -1 ? 'dia' : 'dias'}`
      : days === 0
        ? 'Vence hoje'
        : `Vence em ${days} ${days === 1 ? 'dia' : 'dias'}`;
  const tone: ExpirationTone = days <= 7 ? 'critical' : days <= 14 ? 'warning' : 'safe';
  return { label, tone };
}
