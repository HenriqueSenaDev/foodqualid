import { Prisma } from '@prisma/client';
import { toDateOnly } from '../trainings/schedule';

export type StockLotWithProduct = Prisma.StockLotGetPayload<{
  include: {
    product: {
      select: {
        id: true;
        name: true;
        group: true;
        unitOfMeasure: true;
      };
    };
  };
}>;

export interface StockLotResponse {
  id: string;
  companyId: string;
  product: {
    id: string;
    name: string;
    group: StockLotWithProduct['product']['group'];
    unitOfMeasure: string;
  };
  originalQuantity: number;
  availableQuantity: number;
  originalExpirationDate: string;
  validityAfterPortioningDays: number | null;
  validityAfterOpeningDays: number | null;
  enteredAt: Date;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
}

export function presentStockLot(lot: StockLotWithProduct): StockLotResponse {
  return {
    id: lot.id,
    companyId: lot.companyId,
    product: lot.product,
    originalQuantity: lot.originalQuantity.toNumber(),
    availableQuantity: lot.availableQuantity.toNumber(),
    originalExpirationDate: toDateOnly(lot.originalExpirationDate),
    validityAfterPortioningDays: lot.validityAfterPortioningDays,
    validityAfterOpeningDays: lot.validityAfterOpeningDays,
    enteredAt: lot.enteredAt,
    createdById: lot.createdById,
    createdAt: lot.createdAt,
    updatedAt: lot.updatedAt,
  };
}
