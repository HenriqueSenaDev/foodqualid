import { Prisma, StockPortionStatus } from '@prisma/client';
import { toDateOnly } from '../trainings/schedule';

export const stockPortionInclude = {
  product: {
    select: { id: true, name: true, group: true, unitOfMeasure: true },
  },
  lot: {
    select: { id: true, enteredAt: true, originalExpirationDate: true },
  },
  label: { select: { id: true } },
} satisfies Prisma.StockPortionInclude;

export type StockPortionWithRelations = Prisma.StockPortionGetPayload<{
  include: typeof stockPortionInclude;
}>;

export interface StockPortionResponse {
  id: string;
  companyId: string;
  product: StockPortionWithRelations['product'];
  lot: {
    id: string;
    enteredAt: Date;
    originalExpirationDate: string;
  };
  originalQuantity: number;
  availableQuantity: number;
  status: StockPortionStatus;
  portionedAt: Date;
  createdById: string;
  exitedAt: Date | null;
  exitedById: string | null;
  labelId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export function presentStockPortion(
  portion: StockPortionWithRelations,
): StockPortionResponse {
  return {
    id: portion.id,
    companyId: portion.companyId,
    product: portion.product,
    lot: {
      id: portion.lot.id,
      enteredAt: portion.lot.enteredAt,
      originalExpirationDate: toDateOnly(portion.lot.originalExpirationDate),
    },
    originalQuantity: portion.originalQuantity.toNumber(),
    availableQuantity: portion.availableQuantity.toNumber(),
    status: portion.status,
    portionedAt: portion.portionedAt,
    createdById: portion.createdById,
    exitedAt: portion.exitedAt,
    exitedById: portion.exitedById,
    labelId: portion.label?.id ?? null,
    createdAt: portion.createdAt,
    updatedAt: portion.updatedAt,
  };
}
