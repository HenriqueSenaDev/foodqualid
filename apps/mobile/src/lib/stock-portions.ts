import { httpClient, toApiError } from './http-client';
import type { StockLotProduct } from './stock-lots';

export type StockPortionStatus = 'AVAILABLE' | 'CONSUMED';

export type StockPortion = {
  id: string;
  companyId: string;
  product: StockLotProduct;
  lot: {
    id: string;
    enteredAt: string;
    originalExpirationDate: string;
  };
  originalQuantity: number;
  availableQuantity: number;
  status: StockPortionStatus;
  portionedAt: string;
  createdById: string;
  exitedAt: string | null;
  exitedById: string | null;
  labelId: string | null;
  createdAt: string;
  updatedAt: string;
};

export async function listStockPortions(
  companyId: string,
): Promise<StockPortion[]> {
  try {
    const response = await httpClient.get<StockPortion[]>(
      `/companies/${companyId}/stock/portions`,
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar as porções.');
  }
}

export async function createStockPortion(
  companyId: string,
  lotId: string,
  quantity: number,
): Promise<StockPortion> {
  try {
    const response = await httpClient.post<StockPortion>(
      `/companies/${companyId}/stock/lots/${lotId}/portions`,
      { quantity },
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível porcionar o lote.');
  }
}

export async function exitStockPortion(
  companyId: string,
  portionId: string,
): Promise<StockPortion> {
  try {
    const response = await httpClient.post<StockPortion>(
      `/companies/${companyId}/stock/portions/${portionId}/exit`,
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível registrar a saída da porção.');
  }
}

export async function getStockPortion(
  companyId: string,
  portionId: string,
): Promise<StockPortion> {
  try {
    const response = await httpClient.get<StockPortion>(
      `/companies/${companyId}/stock/portions/${portionId}`,
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível carregar a porção.');
  }
}
