import { Prisma, StockLabelSource, StockPortionStatus } from '@prisma/client';
import { PendingStockLabel } from './presenter';
import { calculateStockLabelValidity } from './validity';

type StockLabelClient = Prisma.TransactionClient;

const productSelect = {
  select: { id: true, name: true, group: true, unitOfMeasure: true },
} as const;

const lotSelect = {
  select: {
    id: true,
    enteredAt: true,
    originalExpirationDate: true,
    validityAfterPortioningDays: true,
    validityAfterOpeningDays: true,
  },
} as const;

const responsibleSelect = { select: { id: true, fullName: true } } as const;

export type PendingPortionLabel = PendingStockLabel & {
  portionStatus: StockPortionStatus;
};

export async function findPendingPortionLabel(
  client: StockLabelClient,
  companyId: string,
  portionId: string,
): Promise<PendingPortionLabel | null> {
  const portion = await client.stockPortion.findFirst({
    where: { id: portionId, companyId },
    include: {
      product: productSelect,
      lot: lotSelect,
      createdBy: responsibleSelect,
    },
  });

  if (!portion) {
    return null;
  }

  return {
    source: StockLabelSource.PORTIONING,
    companyId: portion.companyId,
    portionId: portion.id,
    lotExitId: null,
    product: portion.product,
    lot: { id: portion.lot.id, enteredAt: portion.lot.enteredAt },
    quantity: portion.originalQuantity,
    operationAt: portion.portionedAt,
    originalExpirationDate: portion.lot.originalExpirationDate,
    validity: calculateStockLabelValidity({
      source: StockLabelSource.PORTIONING,
      operationAt: portion.portionedAt,
      validityAfterPortioningDays: portion.lot.validityAfterPortioningDays,
      validityAfterOpeningDays: portion.lot.validityAfterOpeningDays,
    }),
    responsible: portion.createdBy,
    portionStatus: portion.status,
  };
}

export async function findPendingLotExitLabel(
  client: StockLabelClient,
  companyId: string,
  lotExitId: string,
): Promise<PendingStockLabel | null> {
  const exit = await client.stockLotExit.findFirst({
    where: { id: lotExitId, companyId },
    include: {
      product: productSelect,
      lot: lotSelect,
      createdBy: responsibleSelect,
    },
  });

  if (!exit) {
    return null;
  }

  return {
    source: StockLabelSource.OPENING,
    companyId: exit.companyId,
    portionId: null,
    lotExitId: exit.id,
    product: exit.product,
    lot: { id: exit.lot.id, enteredAt: exit.lot.enteredAt },
    quantity: exit.quantity,
    operationAt: exit.exitedAt,
    originalExpirationDate: exit.lot.originalExpirationDate,
    validity: calculateStockLabelValidity({
      source: StockLabelSource.OPENING,
      operationAt: exit.exitedAt,
      validityAfterPortioningDays: exit.lot.validityAfterPortioningDays,
      validityAfterOpeningDays: exit.lot.validityAfterOpeningDays,
    }),
    responsible: exit.createdBy,
  };
}
