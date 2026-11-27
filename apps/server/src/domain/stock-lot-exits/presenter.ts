import { Prisma } from '@prisma/client';
import { toDateOnly } from '../trainings/schedule';

export const stockLotExitInclude = {
  product: {
    select: { id: true, name: true, group: true, unitOfMeasure: true },
  },
  lot: {
    select: { id: true, enteredAt: true, originalExpirationDate: true },
  },
} satisfies Prisma.StockLotExitInclude;

export type StockLotExitWithRelations = Prisma.StockLotExitGetPayload<{
  include: typeof stockLotExitInclude;
}>;

export interface StockLotExitResponse {
  id: string;
  companyId: string;
  product: StockLotExitWithRelations['product'];
  lot: {
    id: string;
    enteredAt: Date;
    originalExpirationDate: string;
  };
  quantity: number;
  remainingQuantity: number;
  exitedAt: Date;
  createdById: string;
  createdAt: Date;
}

export function presentStockLotExit(
  exit: StockLotExitWithRelations,
): StockLotExitResponse {
  return {
    id: exit.id,
    companyId: exit.companyId,
    product: exit.product,
    lot: {
      id: exit.lot.id,
      enteredAt: exit.lot.enteredAt,
      originalExpirationDate: toDateOnly(exit.lot.originalExpirationDate),
    },
    quantity: exit.quantity.toNumber(),
    remainingQuantity: exit.remainingQuantity.toNumber(),
    exitedAt: exit.exitedAt,
    createdById: exit.createdById,
    createdAt: exit.createdAt,
  };
}
