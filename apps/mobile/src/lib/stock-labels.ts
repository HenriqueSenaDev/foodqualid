import { httpClient, toApiError } from './http-client';
import type { LabelDocumentContent } from './stock-label-document';
import type { StockLotProduct } from './stock-lots';
import {
  formatDateOnlyShort,
  formatStockQuantity,
  formatTimestampShort,
  formatValidityDays,
} from './stock-portion-form';

export type StockLabelSource = 'PORTIONING' | 'OPENING';
export type StockLabelStatus = 'PENDING' | 'GENERATED';
export type StockLabelOperation = 'portion' | 'lot-exit';

export type StockLabel = {
  id: string | null;
  status: StockLabelStatus;
  source: StockLabelSource;
  companyId: string;
  portionId: string | null;
  lotExitId: string | null;
  product: StockLotProduct;
  lot: { id: string; enteredAt: string };
  quantity: number;
  operationAt: string;
  originalExpirationDate: string;
  validityDays: number | null;
  newExpirationDate: string | null;
  openingValidityDays: number | null;
  copies: number | null;
  responsible: { id: string; fullName: string };
  createdAt: string | null;
};

function labelPath(
  companyId: string,
  operation: StockLabelOperation,
  operationId: string,
): string {
  return operation === 'portion'
    ? `/companies/${companyId}/stock/portions/${operationId}/label`
    : `/companies/${companyId}/stock/lot-exits/${operationId}/label`;
}

export async function getStockLabel(
  companyId: string,
  operation: StockLabelOperation,
  operationId: string,
): Promise<StockLabel> {
  try {
    const response = await httpClient.get<StockLabel>(
      labelPath(companyId, operation, operationId),
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar a etiqueta.');
  }
}

export async function createStockLabel(
  companyId: string,
  operation: StockLabelOperation,
  operationId: string,
  copies: number,
): Promise<StockLabel> {
  try {
    const response = await httpClient.post<StockLabel>(
      labelPath(companyId, operation, operationId),
      { copies },
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível gerar a etiqueta.');
  }
}

export function toLabelDocumentContent(
  label: StockLabel,
): LabelDocumentContent {
  const isPortioning = label.source === 'PORTIONING';
  return {
    productName: label.product.name,
    quantity: formatStockQuantity(label.quantity, label.product.unitOfMeasure),
    operationLabel: isPortioning ? 'Data de porcionamento' : 'Data de abertura',
    operationDate: formatTimestampShort(label.operationAt),
    originalExpiration: formatDateOnlyShort(label.originalExpirationDate),
    newExpiration: label.newExpirationDate
      ? formatDateOnlyShort(label.newExpirationDate)
      : null,
    openingValidity:
      isPortioning && label.openingValidityDays !== null
        ? formatValidityDays(label.openingValidityDays)
        : null,
    responsible: label.responsible.fullName,
  };
}

export function missingValidityNotice(source: StockLabelSource): string {
  return source === 'PORTIONING'
    ? 'Este lote não tem validade após porcionamento cadastrada. A etiqueta sairá apenas com a validade da embalagem.'
    : 'Este lote não tem validade após abertura cadastrada. A etiqueta sairá apenas com a validade da embalagem.';
}
