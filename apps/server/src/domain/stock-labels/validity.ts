import { StockLabelSource } from '@prisma/client';
import { fromDateOnly, todayInSaoPaulo } from '../stock-lots/date-only';
import { toDateOnly } from '../trainings/schedule';

export interface StockLabelValidityInput {
  source: StockLabelSource;
  operationAt: Date;
  validityAfterPortioningDays: number | null;
  validityAfterOpeningDays: number | null;
}

export interface StockLabelValidity {
  validityDays: number | null;
  newExpirationDate: string | null;
  openingValidityDays: number | null;
}

export function addDaysToDateOnly(value: string, days: number): string {
  const date = fromDateOnly(value);
  date.setUTCDate(date.getUTCDate() + days);
  return toDateOnly(date);
}

export function calculateStockLabelValidity(
  input: StockLabelValidityInput,
): StockLabelValidity {
  const isPortioning = input.source === StockLabelSource.PORTIONING;
  const validityDays = isPortioning
    ? input.validityAfterPortioningDays
    : input.validityAfterOpeningDays;

  return {
    validityDays,
    newExpirationDate:
      validityDays === null
        ? null
        : addDaysToDateOnly(todayInSaoPaulo(input.operationAt), validityDays),
    openingValidityDays: isPortioning ? input.validityAfterOpeningDays : null,
  };
}
