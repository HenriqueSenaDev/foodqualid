import { httpClient, toApiError } from './http-client';
import type { StockLotProduct } from './stock-lots';

export type StockLotExit = {
  id: string;
  companyId: string;
  product: StockLotProduct;
  lot: {
    id: string;
    enteredAt: string;
    originalExpirationDate: string;
  };
  quantity: number;
  remainingQuantity: number;
  exitedAt: string;
  createdById: string;
  createdAt: string;
};

export async function createStockLotExit(
  companyId: string,
  lotId: string,
  quantity: number,
): Promise<StockLotExit> {
  try {
    const response = await httpClient.post<StockLotExit>(
      `/companies/${companyId}/stock/lots/${lotId}/exits`,
      { quantity },
    );
    return response.data;
  } catch (error) {
    throw toApiError(error, 'Não foi possível registrar a saída do lote.');
  }
}
