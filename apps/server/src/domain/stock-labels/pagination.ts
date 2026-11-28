import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export const DEFAULT_STOCK_LABEL_PAGE_SIZE = 20;
export const MAX_STOCK_LABEL_PAGE_SIZE = 50;
export const MAX_STOCK_LABEL_PAGE = 10000;

export class StockLabelPageQuery {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'A página deve ser um número inteiro' })
  @Min(1, { message: 'A página deve ser no mínimo 1' })
  @Max(MAX_STOCK_LABEL_PAGE, {
    message: `A página deve ser no máximo ${MAX_STOCK_LABEL_PAGE}`,
  })
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'O tamanho da página deve ser um número inteiro' })
  @Min(1, { message: 'O tamanho da página deve ser no mínimo 1' })
  @Max(MAX_STOCK_LABEL_PAGE_SIZE, {
    message: `O tamanho da página deve ser no máximo ${MAX_STOCK_LABEL_PAGE_SIZE}`,
  })
  pageSize?: number;
}

export interface StockLabelPage<T> {
  items: T[];
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export function resolveStockLabelPage(query: StockLabelPageQuery) {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? DEFAULT_STOCK_LABEL_PAGE_SIZE;
  return { page, pageSize, skip: (page - 1) * pageSize };
}

export function toStockLabelPage<T>(
  rows: T[],
  page: number,
  pageSize: number,
): StockLabelPage<T> {
  return {
    items: rows.slice(0, pageSize),
    page,
    pageSize,
    hasMore: rows.length > pageSize,
  };
}
