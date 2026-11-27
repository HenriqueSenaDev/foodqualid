import 'reflect-metadata';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, StockPortionStatus, UserRole } from '@prisma/client';
import { PrismaService } from '../src/common/database/prisma.service';
import { ExitStockPortionUseCase } from '../src/domain/stock-portions/use-cases/exit/use-case';

const actor = {
  sub: 'employee',
  email: 'employee@example.com',
  role: UserRole.EMPLOYEE,
};

const exitedAt = new Date('2026-11-28T12:00:00Z');

const consumedRow = {
  id: 'portion',
  companyId: 'company',
  lotId: 'lot',
  productId: 'product',
  originalQuantity: new Prisma.Decimal(3),
  availableQuantity: new Prisma.Decimal(0),
  status: StockPortionStatus.CONSUMED,
  portionedAt: new Date('2026-11-06T12:00:00Z'),
  createdById: 'employee',
  exitedAt,
  exitedById: 'employee',
  createdAt: new Date('2026-11-06T12:00:00Z'),
  updatedAt: exitedAt,
  product: { id: 'product', name: 'Filé de frango', group: 'MEAT', unitOfMeasure: 'kg' },
  lot: {
    id: 'lot',
    enteredAt: new Date('2026-11-03T12:00:00Z'),
    originalExpirationDate: new Date('2026-11-29T00:00:00Z'),
  },
};

function setup({
  company = { id: 'company' } as object | null,
  lockedPortions = [
    { id: 'portion', status: StockPortionStatus.AVAILABLE },
  ] as unknown[],
} = {}) {
  const tx = {
    $queryRaw: jest.fn().mockResolvedValue(lockedPortions),
    stockPortion: { update: jest.fn().mockResolvedValue(consumedRow) },
  };
  const prisma = {
    company: { findFirst: jest.fn().mockResolvedValue(company) },
    $transaction: jest.fn((callback: (client: typeof tx) => unknown) =>
      callback(tx),
    ),
  };
  return {
    tx,
    prisma,
    exit: new ExitStockPortionUseCase(prisma as unknown as PrismaService),
  };
}

describe('registering a stock portion exit', () => {
  it('locks the portion and consumes it whole, recording when and who', async () => {
    const { tx, prisma, exit } = setup();

    const result = await exit.execute('company', 'portion', actor);

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    const [lockSql] = tx.$queryRaw.mock.calls[0];
    expect(lockSql.join('')).toContain('FOR UPDATE');
    expect(tx.stockPortion.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'portion' },
        data: {
          status: StockPortionStatus.CONSUMED,
          availableQuantity: new Prisma.Decimal(0),
          exitedAt: expect.any(Date),
          exitedById: 'employee',
        },
      }),
    );
    expect(result).toMatchObject({
      id: 'portion',
      status: StockPortionStatus.CONSUMED,
      originalQuantity: 3,
      availableQuantity: 0,
      exitedAt,
      exitedById: 'employee',
    });
  });

  it('rejects a portion that already left the stock without writing', async () => {
    const { tx, exit } = setup({
      lockedPortions: [{ id: 'portion', status: StockPortionStatus.CONSUMED }],
    });

    await expect(exit.execute('company', 'portion', actor)).rejects.toThrow(
      new ConflictException('A porção já saiu do estoque'),
    );
    expect(tx.stockPortion.update).not.toHaveBeenCalled();
  });

  it('answers not found when the portion is outside the company', async () => {
    const { tx, exit } = setup({ lockedPortions: [] });

    await expect(
      exit.execute('company', 'other-portion', actor),
    ).rejects.toThrow(NotFoundException);
    expect(tx.stockPortion.update).not.toHaveBeenCalled();
  });

  it('does not open a transaction when stock access is denied', async () => {
    const { prisma, exit } = setup({ company: null });

    await expect(
      exit.execute('other-company', 'portion', actor),
    ).rejects.toThrow(NotFoundException);
    await expect(
      exit.execute('company', 'portion', { ...actor, role: UserRole.OWNER }),
    ).rejects.toThrow(ForbiddenException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
