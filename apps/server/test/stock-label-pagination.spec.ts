import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  StockLabelPageQuery,
  resolveStockLabelPage,
  toStockLabelPage,
} from '../src/domain/stock-labels/pagination';

describe('paginating the labels', () => {
  it('starts on the first page with 20 items by default', () => {
    expect(resolveStockLabelPage({})).toEqual({
      page: 1,
      pageSize: 20,
      skip: 0,
    });
    expect(resolveStockLabelPage({ page: 3, pageSize: 10 })).toEqual({
      page: 3,
      pageSize: 10,
      skip: 20,
    });
  });

  it('uses the extra row only to tell whether there is a next page', () => {
    expect(toStockLabelPage([1, 2, 3], 1, 2)).toEqual({
      items: [1, 2],
      page: 1,
      pageSize: 2,
      hasMore: true,
    });
    expect(toStockLabelPage([1, 2], 1, 2).hasMore).toBe(false);
  });

  it.each([
    { page: 0 },
    { page: 1.5 },
    { page: 10001 },
    { page: '1000000000000000000' },
    { pageSize: 0 },
    { pageSize: 51 },
  ])(
    'rejects %p',
    async (query) => {
      const dto = plainToInstance(StockLabelPageQuery, query);
      expect(await validate(dto)).not.toHaveLength(0);
    },
  );

  it('accepts page values sent as text', async () => {
    const dto = plainToInstance(StockLabelPageQuery, {
      page: '10000',
      pageSize: '50',
    });
    expect(await validate(dto)).toHaveLength(0);
    expect(dto).toMatchObject({ page: 10000, pageSize: 50 });
  });
});
