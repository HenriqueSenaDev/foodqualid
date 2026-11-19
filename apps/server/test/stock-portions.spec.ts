import 'reflect-metadata';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, StockPortionStatus, UserRole } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PrismaService } from '../src/common/database/prisma.service';
import { CreateStockPortionDto } from '../src/domain/stock-portions/use-cases/create/dto';
import { CreateStockPortionUseCase } from '../src/domain/stock-portions/use-cases/create/use-case';
import { ListStockPortionsUseCase } from '../src/domain/stock-portions/use-cases/list/use-case';

const actor = {
  sub: 'employee',
  email: 'employee@example.com',
  role: UserRole.EMPLOYEE,
};

const portionRow = {
  id: 'portion',
  companyId: 'company',
  lotId: 'lot',
  productId: 'product',
  originalQuantity: new Prisma.Decimal(3),
  availableQuantity: new Prisma.Decimal(3),
  status: StockPortionStatus.AVAILABLE,
  portionedAt: new Date('2026-11-17T12:00:00Z'),
  createdById: 'employee',
  createdAt: new Date('2026-11-17T12:00:00Z'),
  updatedAt: new Date('2026-11-17T12:00:00Z'),
  product: { id: 'product', name: 'Filé de frango', group: 'MEAT', unitOfMeasure: 'kg' },
  lot: {
    id: 'lot',
    enteredAt: new Date('2026-11-03T12:00:00Z'),
    originalExpirationDate: new Date('2026-11-20T00:00:00Z'),
  },
};

function setup({
  company = { id: 'company' } as object | null,
  lockedLots = [
    { id: 'lot', productId: 'product', availableQuantity: new Prisma.Decimal(12) },
  ] as unknown[],
} = {}) {
  const tx = {
    $queryRaw: jest.fn().mockResolvedValue(lockedLots),
    stockLot: { update: jest.fn().mockResolvedValue({}) },
    stockPortion: { create: jest.fn().mockResolvedValue(portionRow) },
  };
  const prisma = {
    company: { findFirst: jest.fn().mockResolvedValue(company) },
    stockPortion: { findMany: jest.fn().mockResolvedValue([portionRow]) },
    $transaction: jest.fn((callback: (client: typeof tx) => unknown) =>
      callback(tx),
    ),
  };
  const client = prisma as unknown as PrismaService;
  return {
    tx,
    prisma,
    create: new CreateStockPortionUseCase(client),
    list: new ListStockPortionsUseCase(client),
  };
}

describe('portioning a stock lot', () => {
  it('locks the lot, decrements its balance and creates the portion in one transaction', async () => {
    const { tx, prisma, create } = setup();

    const result = await create.execute('company', 'lot', { quantity: 3 }, actor);

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    const [lockSql] = tx.$queryRaw.mock.calls[0];
    expect(lockSql.join('')).toContain('FOR UPDATE');
    expect(tx.stockLot.update).toHaveBeenCalledWith({
      where: { id: 'lot' },
      data: { availableQuantity: new Prisma.Decimal(9) },
    });
    expect(tx.stockPortion.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          companyId: 'company',
          lotId: 'lot',
          productId: 'product',
          originalQuantity: new Prisma.Decimal(3),
          availableQuantity: new Prisma.Decimal(3),
          createdById: 'employee',
        },
      }),
    );
    expect(result).toMatchObject({
      id: 'portion',
      originalQuantity: 3,
      availableQuantity: 3,
      lot: { id: 'lot', originalExpirationDate: '2026-11-20' },
    });
  });

  it('allows portioning the whole remaining balance', async () => {
    const { tx, create } = setup({
      lockedLots: [
        { id: 'lot', productId: 'product', availableQuantity: new Prisma.Decimal('2.5') },
      ],
    });

    await create.execute('company', 'lot', { quantity: 2.5 }, actor);

    expect(tx.stockLot.update).toHaveBeenCalledWith({
      where: { id: 'lot' },
      data: { availableQuantity: new Prisma.Decimal(0) },
    });
  });

  it('rejects a quantity above the balance read after the lock without writing', async () => {
    const { tx, create } = setup({
      lockedLots: [
        { id: 'lot', productId: 'product', availableQuantity: new Prisma.Decimal('2.99') },
      ],
    });

    await expect(
      create.execute('company', 'lot', { quantity: 3 }, actor),
    ).rejects.toThrow(ConflictException);
    expect(tx.stockLot.update).not.toHaveBeenCalled();
    expect(tx.stockPortion.create).not.toHaveBeenCalled();
  });

  it('rejects portioning an empty lot', async () => {
    const { tx, create } = setup({
      lockedLots: [
        { id: 'lot', productId: 'product', availableQuantity: new Prisma.Decimal(0) },
      ],
    });

    await expect(
      create.execute('company', 'lot', { quantity: 1 }, actor),
    ).rejects.toThrow('O lote não possui saldo disponível');
    expect(tx.stockPortion.create).not.toHaveBeenCalled();
  });

  it('answers not found when the lot is outside the company', async () => {
    const { tx, create } = setup({ lockedLots: [] });

    await expect(
      create.execute('company', 'other-lot', { quantity: 1 }, actor),
    ).rejects.toThrow(NotFoundException);
    expect(tx.stockLot.update).not.toHaveBeenCalled();
  });

  it('does not open a transaction when stock access is denied', async () => {
    const { prisma, create } = setup({ company: null });

    await expect(
      create.execute('other-company', 'lot', { quantity: 1 }, actor),
    ).rejects.toThrow(NotFoundException);
    await expect(
      create.execute('company', 'lot', { quantity: 1 }, { ...actor, role: UserRole.OWNER }),
    ).rejects.toThrow(ForbiddenException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});

describe('portion quantity payload', () => {
  async function errorsFor(quantity: unknown) {
    const dto = plainToInstance(CreateStockPortionDto, { quantity });
    return (await validate(dto)).flatMap((error) =>
      Object.values(error.constraints ?? {}),
    );
  }

  it('accepts positive quantities with up to two decimal places', async () => {
    expect(await errorsFor(0.01)).toEqual([]);
    expect(await errorsFor('1.25')).toEqual([]);
  });

  it('rejects zero, negative and over-precise quantities', async () => {
    expect(await errorsFor(0)).toContain('A quantidade deve ser maior que zero');
    expect(await errorsFor(-1)).toContain('A quantidade deve ser maior que zero');
    expect(await errorsFor(1.234)).toContain(
      'A quantidade deve ter no máximo duas casas decimais',
    );
  });
});

describe('listing stock portions', () => {
  it('returns available portions ordered by the origin lot expiration', async () => {
    const { prisma, list } = setup();

    const result = await list.execute('company', actor);

    expect(prisma.stockPortion.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          companyId: 'company',
          status: StockPortionStatus.AVAILABLE,
          availableQuantity: { gt: expect.anything() },
          product: { deletedAt: null },
        },
        orderBy: [
          { lot: { originalExpirationDate: 'asc' } },
          { portionedAt: 'asc' },
        ],
      }),
    );
    expect(result[0]).toMatchObject({
      product: { name: 'Filé de frango' },
      lot: { enteredAt: portionRow.lot.enteredAt },
      portionedAt: portionRow.portionedAt,
    });
  });

  it('does not query portions when stock access is denied', async () => {
    const { prisma, list } = setup({ company: null });

    await expect(list.execute('other-company', actor)).rejects.toThrow(
      NotFoundException,
    );
    expect(prisma.stockPortion.findMany).not.toHaveBeenCalled();
  });
});
