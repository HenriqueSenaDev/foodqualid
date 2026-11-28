import { httpClient, toApiError } from './http-client';
import { describeLabelCount, type LabelDocumentContent } from './stock-label-document';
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

export type StockLabelPage = {
  items: StockLabel[];
  page: number;
  pageSize: number;
  hasMore: boolean;
};

export function labelOperationOf(label: StockLabel): {
  operation: StockLabelOperation;
  operationId: string;
} {
  return label.portionId
    ? { operation: 'portion', operationId: label.portionId }
    : { operation: 'lot-exit', operationId: label.lotExitId ?? '' };
}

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

export async function listPendingStockLabels(
  companyId: string,
  page = 1,
): Promise<StockLabelPage> {
  try {
    const response = await httpClient.get<StockLabelPage>(
      `/companies/${companyId}/stock/pending-labels`,
      { params: { page } },
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar as etiquetas pendentes.');
  }
}

export async function listStockLabelHistory(
  companyId: string,
  page = 1,
): Promise<StockLabelPage> {
  try {
    const response = await httpClient.get<StockLabelPage>(
      `/companies/${companyId}/stock/labels`,
      { params: { page } },
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar o histórico de etiquetas.');
  }
}

export async function getStockLabelById(
  companyId: string,
  labelId: string,
): Promise<StockLabel> {
  try {
    const response = await httpClient.get<StockLabel>(
      `/companies/${companyId}/stock/labels/${labelId}`,
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar a etiqueta.');
  }
}

export function describePendingLabel(label: StockLabel): {
  title: string;
  detail: string;
  origin: string;
} {
  const quantity = formatStockQuantity(label.quantity, label.product.unitOfMeasure);
  const operationDate = formatTimestampShort(label.operationAt);
  return {
    title: label.product.name,
    detail:
      label.source === 'PORTIONING'
        ? `${quantity} · porcionado em ${operationDate}`
        : `${quantity} · aberto em ${operationDate}`,
    origin: `Lote de ${formatTimestampShort(label.lot.enteredAt)}`,
  };
}

export function describeLabelHistory(label: StockLabel): {
  title: string;
  detail: string;
  validity: string;
} {
  const quantity = formatStockQuantity(label.quantity, label.product.unitOfMeasure);
  return {
    title: label.product.name,
    detail: `${quantity} · ${describeLabelCount(label.copies ?? 1)}`,
    validity: label.newExpirationDate
      ? `Nova validade: ${formatDateOnlyShort(label.newExpirationDate)}`
      : `Validade original: ${formatDateOnlyShort(label.originalExpirationDate)}`,
  };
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
