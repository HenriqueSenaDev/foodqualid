import { Prisma, StockLabelSource } from '@prisma/client';
import { fromDateOnly } from '../stock-lots/date-only';
import { toDateOnly } from '../trainings/schedule';
import { StockLabelValidity } from './validity';

export const stockLabelInclude = {
  product: {
    select: { id: true, name: true, group: true, unitOfMeasure: true },
  },
  lot: { select: { id: true, enteredAt: true } },
  responsible: { select: { id: true, fullName: true } },
} satisfies Prisma.StockLabelInclude;

export type StockLabelWithRelations = Prisma.StockLabelGetPayload<{
  include: typeof stockLabelInclude;
}>;

export type StockLabelStatus = 'PENDING' | 'GENERATED';

export interface StockLabelResponse {
  id: string | null;
  status: StockLabelStatus;
  source: StockLabelSource;
  companyId: string;
  portionId: string | null;
  lotExitId: string | null;
  product: StockLabelWithRelations['product'];
  lot: StockLabelWithRelations['lot'];
  quantity: number;
  operationAt: Date;
  originalExpirationDate: string;
  validityDays: number | null;
  newExpirationDate: string | null;
  openingValidityDays: number | null;
  copies: number | null;
  responsible: StockLabelWithRelations['responsible'];
  createdAt: Date | null;
}

export interface PendingStockLabel {
  source: StockLabelSource;
  companyId: string;
  portionId: string | null;
  lotExitId: string | null;
  product: StockLabelWithRelations['product'];
  lot: StockLabelWithRelations['lot'];
  quantity: Prisma.Decimal;
  operationAt: Date;
  originalExpirationDate: Date;
  validity: StockLabelValidity;
  responsible: StockLabelWithRelations['responsible'];
}

export function presentStockLabel(
  label: StockLabelWithRelations,
): StockLabelResponse {
  return {
    id: label.id,
    status: 'GENERATED',
    source: label.source,
    companyId: label.companyId,
    portionId: label.portionId,
    lotExitId: label.lotExitId,
    product: label.product,
    lot: label.lot,
    quantity: label.quantity.toNumber(),
    operationAt: label.operationAt,
    originalExpirationDate: toDateOnly(label.originalExpirationDate),
    validityDays: label.validityDays,
    newExpirationDate: label.newExpirationDate
      ? toDateOnly(label.newExpirationDate)
      : null,
    openingValidityDays: label.openingValidityDays,
    copies: label.copies,
    responsible: label.responsible,
    createdAt: label.createdAt,
  };
}

export function presentPendingStockLabel(
  pending: PendingStockLabel,
): StockLabelResponse {
  return {
    id: null,
    status: 'PENDING',
    source: pending.source,
    companyId: pending.companyId,
    portionId: pending.portionId,
    lotExitId: pending.lotExitId,
    product: pending.product,
    lot: pending.lot,
    quantity: pending.quantity.toNumber(),
    operationAt: pending.operationAt,
    originalExpirationDate: toDateOnly(pending.originalExpirationDate),
    validityDays: pending.validity.validityDays,
    newExpirationDate: pending.validity.newExpirationDate,
    openingValidityDays: pending.validity.openingValidityDays,
    copies: null,
    responsible: pending.responsible,
    createdAt: null,
  };
}

export function toStockLabelCreateData(
  pending: PendingStockLabel,
  copies: number,
  createdById: string,
): Prisma.StockLabelUncheckedCreateInput {
  return {
    companyId: pending.companyId,
    source: pending.source,
    portionId: pending.portionId,
    lotExitId: pending.lotExitId,
    lotId: pending.lot.id,
    productId: pending.product.id,
    quantity: pending.quantity,
    operationAt: pending.operationAt,
    originalExpirationDate: pending.originalExpirationDate,
    validityDays: pending.validity.validityDays,
    newExpirationDate: pending.validity.newExpirationDate
      ? fromDateOnly(pending.validity.newExpirationDate)
      : null,
    openingValidityDays: pending.validity.openingValidityDays,
    copies,
    responsibleId: pending.responsible.id,
    createdById,
  };
}
