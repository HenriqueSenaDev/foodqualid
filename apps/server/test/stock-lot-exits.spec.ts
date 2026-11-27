import 'reflect-metadata';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, UserRole } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PrismaService } from '../src/common/database/prisma.service';
import { CreateStockLotExitDto } from '../src/domain/stock-lot-exits/use-cases/create/dto';
import { CreateStockLotExitUseCase } from '../src/domain/stock-lot-exits/use-cases/create/use-case';

const actor = {
  sub: 'employee',
  email: 'employee@example.com',
  role: UserRole.EMPLOYEE,
};

const exitRow = {
  id: 'exit',
  companyId: 'company',
  lotId: 'lot',
  productId: 'product',
  quantity: new Prisma.Decimal(2),
  remainingQuantity: new Prisma.Decimal(10),
  exitedAt: new Date('2026-11-27T12:00:00Z'),
  createdById: 'employee',
  createdAt: new Date('2026-11-27T12:00:00Z'),
  product: { id: 'product', name: 'Filé de frango', group: 'MEAT', unitOfMeasure: 'kg' },
  lot: {
    id: 'lot',
    enteredAt: new Date('2026-11-03T12:00:00Z'),
    originalExpirationDate: new Date('2026-11-29T00:00:00Z'),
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
    stockLotExit: { create: jest.fn().mockResolvedValue(exitRow) },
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
    create: new CreateStockLotExitUseCase(prisma as unknown as PrismaService),
  };
}

describe('registering a stock lot exit', () => {
  it('locks the lot, decrements its balance and records the exit with the remaining balance', async () => {
    const { tx, prisma, create } = setup();

    const result = await create.execute('company', 'lot', { quantity: 2 }, actor);

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    const [lockSql] = tx.$queryRaw.mock.calls[0];
    expect(lockSql.join('')).toContain('FOR UPDATE');
    expect(tx.stockLot.update).toHaveBeenCalledWith({
      where: { id: 'lot' },
      data: { availableQuantity: new Prisma.Decimal(10) },
    });
    expect(tx.stockLotExit.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          companyId: 'company',
          lotId: 'lot',
          productId: 'product',
          quantity: new Prisma.Decimal(2),
          remainingQuantity: new Prisma.Decimal(10),
          createdById: 'employee',
        },
      }),
    );
    expect(result).toMatchObject({
      id: 'exit',
      quantity: 2,
      remainingQuantity: 10,
      lot: { id: 'lot', originalExpirationDate: '2026-11-29' },
    });
  });

  it('allows the whole remaining balance to leave the lot', async () => {
    const { tx, create } = setup({
      lockedLots: [
        { id: 'lot', productId: 'product', availableQuantity: new Prisma.Decimal('1.75') },
      ],
    });

    await create.execute('company', 'lot', { quantity: 1.75 }, actor);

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
    expect(tx.stockLotExit.create).not.toHaveBeenCalled();
  });

  it('rejects an exit from an empty lot', async () => {
    const { tx, create } = setup({
      lockedLots: [
        { id: 'lot', productId: 'product', availableQuantity: new Prisma.Decimal(0) },
      ],
    });

    await expect(
      create.execute('company', 'lot', { quantity: 1 }, actor),
    ).rejects.toThrow('O lote não possui saldo disponível');
    expect(tx.stockLotExit.create).not.toHaveBeenCalled();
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

describe('lot exit quantity payload', () => {
  async function errorsFor(quantity: unknown) {
    const dto = plainToInstance(CreateStockLotExitDto, { quantity });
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
