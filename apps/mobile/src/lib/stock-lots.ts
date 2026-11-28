import { httpClient, toApiError } from './http-client';
import type { ProductGroup } from './products';

export type StockLotProduct = {
  id: string;
  name: string;
  group: ProductGroup;
  unitOfMeasure: string;
};

export type StockLot = {
  id: string;
  companyId: string;
  product: StockLotProduct;
  originalQuantity: number;
  availableQuantity: number;
  originalExpirationDate: string;
  validityAfterPortioningDays: number | null;
  validityAfterOpeningDays: number | null;
  enteredAt: string;
  createdById: string;
  createdAt: string;
  updatedAt: string;
};

export type CreateStockLotPayload = {
  productId: string;
  quantity: number;
  originalExpirationDate: string;
  validityAfterPortioningDays?: number;
  validityAfterOpeningDays?: number;
};

export async function listStockLots(companyId: string, filters: { group?: ProductGroup; expirationOrder?: 'asc' | 'desc' } = {}): Promise<StockLot[]> {
  try {
    const response = await httpClient.get<StockLot[]>(
      `/companies/${companyId}/stock/lots`,
      { params: filters },
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar os lotes.');
  }
}

export async function createStockLot(
  companyId: string,
  payload: CreateStockLotPayload,
): Promise<StockLot> {
  try {
    const response = await httpClient.post<StockLot>(
      `/companies/${companyId}/stock/lots`,
      payload,
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível registrar a entrada do lote.');
  }
}

export async function getStockLot(
  companyId: string,
  lotId: string,
): Promise<StockLot> {
  try {
    const response = await httpClient.get<StockLot>(
      `/companies/${companyId}/stock/lots/${lotId}`,
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar o lote.');
  }
}
