import 'reflect-metadata';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Prisma, StockPortionStatus, UserRole } from '@prisma/client';
import { PrismaService } from '../src/common/database/prisma.service';
import { GetStockLotUseCase } from '../src/domain/stock-lots/use-cases/get/use-case';
import { GetStockPortionUseCase } from '../src/domain/stock-portions/use-cases/get/use-case';

const actor = {
  sub: 'employee',
  email: 'employee@example.com',
  role: UserRole.EMPLOYEE,
};

const product = { id: 'product', name: 'Filé de frango', group: 'MEAT', unitOfMeasure: 'kg' };

const lotRow = {
  id: 'lot',
  companyId: 'company',
  productId: 'product',
  originalQuantity: new Prisma.Decimal(12),
  availableQuantity: new Prisma.Decimal(12),
  originalExpirationDate: new Date('2026-11-10T00:00:00Z'),
  validityAfterPortioningDays: 90,
  validityAfterOpeningDays: 3,
  enteredAt: new Date('2026-11-03T12:00:00Z'),
  createdById: 'employee',
  createdAt: new Date('2026-11-03T12:00:00Z'),
  updatedAt: new Date('2026-11-03T12:00:00Z'),
  product,
};

const portionRow = {
  id: 'portion',
  companyId: 'company',
  lotId: 'lot',
  productId: 'product',
  originalQuantity: new Prisma.Decimal(3),
  availableQuantity: new Prisma.Decimal(3),
  status: StockPortionStatus.AVAILABLE,
  portionedAt: new Date('2026-11-06T12:00:00Z'),
  createdById: 'employee',
  exitedAt: null,
  exitedById: null,
  createdAt: new Date('2026-11-06T12:00:00Z'),
  updatedAt: new Date('2026-11-06T12:00:00Z'),
  product,
  lot: {
    id: 'lot',
    enteredAt: lotRow.enteredAt,
    originalExpirationDate: lotRow.originalExpirationDate,
  },
};

function setup({
  company = { id: 'company' } as object | null,
  lot = lotRow as object | null,
  portion = portionRow as object | null,
} = {}) {
  const prisma = {
    company: { findFirst: jest.fn().mockResolvedValue(company) },
    stockLot: { findFirst: jest.fn().mockResolvedValue(lot) },
    stockPortion: { findFirst: jest.fn().mockResolvedValue(portion) },
  };
  const client = prisma as unknown as PrismaService;
  return {
    prisma,
    getLot: new GetStockLotUseCase(client),
    getPortion: new GetStockPortionUseCase(client),
  };
}

describe('stock lot details', () => {
  it('returns an available lot of the company with its validity settings', async () => {
    const { prisma, getLot } = setup();

    const result = await getLot.execute('company', 'lot', actor);

    expect(prisma.stockLot.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: 'lot',
          companyId: 'company',
          availableQuantity: { gt: expect.anything() },
          product: { deletedAt: null },
        },
      }),
    );
    expect(result).toMatchObject({
      id: 'lot',
      availableQuantity: 12,
      originalExpirationDate: '2026-11-10',
      validityAfterPortioningDays: 90,
      validityAfterOpeningDays: 3,
      product: { name: 'Filé de frango', group: 'MEAT' },
    });
  });

  it('answers not found for a lot that is empty or outside the company', async () => {
    const { getLot } = setup({ lot: null });

    await expect(getLot.execute('company', 'lot', actor)).rejects.toThrow(
      new NotFoundException('Lote não encontrado'),
    );
  });

  it('does not read the lot when stock access is denied', async () => {
    const { prisma, getLot } = setup({ company: null });

    await expect(getLot.execute('other', 'lot', actor)).rejects.toThrow(
      NotFoundException,
    );
    await expect(
      getLot.execute('company', 'lot', { ...actor, role: UserRole.OWNER }),
    ).rejects.toThrow(ForbiddenException);
    expect(prisma.stockLot.findFirst).not.toHaveBeenCalled();
  });
});

describe('stock portion details', () => {
  it('returns an available portion of the company with its origin lot', async () => {
    const { prisma, getPortion } = setup();

    const result = await getPortion.execute('company', 'portion', actor);

    expect(prisma.stockPortion.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: 'portion',
          companyId: 'company',
          status: StockPortionStatus.AVAILABLE,
          availableQuantity: { gt: expect.anything() },
          product: { deletedAt: null },
        },
      }),
    );
    expect(result).toMatchObject({
      id: 'portion',
      availableQuantity: 3,
      portionedAt: portionRow.portionedAt,
      lot: { id: 'lot', enteredAt: lotRow.enteredAt },
    });
  });

  it('answers not found for a portion that already left or is outside the company', async () => {
    const { getPortion } = setup({ portion: null });

    await expect(
      getPortion.execute('company', 'portion', actor),
    ).rejects.toThrow(new NotFoundException('Porção não encontrada'));
  });

  it('does not read the portion when stock access is denied', async () => {
    const { prisma, getPortion } = setup({ company: null });

    await expect(
      getPortion.execute('other', 'portion', actor),
    ).rejects.toThrow(NotFoundException);
    expect(prisma.stockPortion.findFirst).not.toHaveBeenCalled();
  });
});
