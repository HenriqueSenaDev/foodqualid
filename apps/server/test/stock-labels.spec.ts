import 'reflect-metadata';
import { ConflictException, NotFoundException } from '@nestjs/common';
import {
  Prisma,
  StockLabelSource,
  StockPortionStatus,
  UserRole,
} from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PrismaService } from '../src/common/database/prisma.service';
import { CreateStockLabelDto } from '../src/domain/stock-labels/dto';
import { CreateStockLotExitLabelUseCase } from '../src/domain/stock-labels/use-cases/create-lot-exit-label/use-case';
import { CreateStockPortionLabelUseCase } from '../src/domain/stock-labels/use-cases/create-portion-label/use-case';
import { GetStockPortionLabelUseCase } from '../src/domain/stock-labels/use-cases/get-portion-label/use-case';
import { calculateStockLabelValidity } from '../src/domain/stock-labels/validity';

const actor = {
  sub: 'employee',
  email: 'employee@example.com',
  role: UserRole.EMPLOYEE,
};

const product = {
  id: 'product',
  name: 'Filé de frango',
  group: 'MEAT',
  unitOfMeasure: 'kg',
};

const lot = {
  id: 'lot',
  enteredAt: new Date('2026-11-03T12:00:00Z'),
  originalExpirationDate: new Date('2026-11-10T00:00:00Z'),
  validityAfterPortioningDays: 90,
  validityAfterOpeningDays: 3,
};

const responsible = { id: 'employee', fullName: 'Jane Doe' };

function portionRow(overrides: object = {}) {
  return {
    id: 'portion',
    companyId: 'company',
    originalQuantity: new Prisma.Decimal(3),
    portionedAt: new Date('2026-11-09T02:30:00Z'),
    status: StockPortionStatus.AVAILABLE,
    product,
    lot,
    createdBy: responsible,
    ...overrides,
  };
}

const lotExitRow = {
  id: 'exit',
  companyId: 'company',
  quantity: new Prisma.Decimal(2.5),
  exitedAt: new Date('2026-11-09T15:00:00Z'),
  product,
  lot,
  createdBy: responsible,
};

function labelRow(data: Record<string, unknown>) {
  return {
    id: 'label',
    createdAt: new Date('2026-11-09T15:05:00Z'),
    ...data,
    product,
    lot: { id: lot.id, enteredAt: lot.enteredAt },
    responsible,
  };
}

function setup({
  portion = portionRow() as object | null,
  existingLabel = null as object | null,
  locked = [{ id: 'locked' }] as unknown[],
  createError = null as Error | null,
} = {}) {
  const client = {
    $queryRaw: jest.fn().mockResolvedValue(locked),
    stockPortion: { findFirst: jest.fn().mockResolvedValue(portion) },
    stockLotExit: { findFirst: jest.fn().mockResolvedValue(lotExitRow) },
    stockLabel: {
      findFirst: jest.fn().mockResolvedValue(existingLabel),
      findUnique: jest.fn().mockResolvedValue(existingLabel),
      create: jest.fn(({ data }: { data: Record<string, unknown> }) =>
        createError
          ? Promise.reject(createError)
          : Promise.resolve(labelRow(data)),
      ),
    },
  };
  const prisma = {
    ...client,
    company: { findFirst: jest.fn().mockResolvedValue({ id: 'company' }) },
    $transaction: jest.fn((callback: (tx: typeof client) => unknown) =>
      callback(client),
    ),
  };
  const service = prisma as unknown as PrismaService;
  return {
    client,
    getPortion: new GetStockPortionLabelUseCase(service),
    createPortion: new CreateStockPortionLabelUseCase(service),
    createLotExit: new CreateStockLotExitLabelUseCase(service),
  };
}

describe('calculating the label validity', () => {
  it('adds the portioning days to the operation date in São Paulo and keeps the opening days only as a hint', () => {
    expect(
      calculateStockLabelValidity({
        source: StockLabelSource.PORTIONING,
        operationAt: new Date('2026-11-09T02:30:00Z'),
        validityAfterPortioningDays: 90,
        validityAfterOpeningDays: 3,
      }),
    ).toEqual({
      validityDays: 90,
      newExpirationDate: '2027-02-06',
      openingValidityDays: 3,
    });
  });

  it('uses the opening days for an opening and may go past the original expiration', () => {
    expect(
      calculateStockLabelValidity({
        source: StockLabelSource.OPENING,
        operationAt: new Date('2026-11-09T15:00:00Z'),
        validityAfterPortioningDays: 90,
        validityAfterOpeningDays: 3,
      }),
    ).toEqual({
      validityDays: 3,
      newExpirationDate: '2026-11-12',
      openingValidityDays: null,
    });
  });

  it('leaves the new validity empty when the lot has no days for that operation', () => {
    expect(
      calculateStockLabelValidity({
        source: StockLabelSource.OPENING,
        operationAt: new Date('2026-11-09T15:00:00Z'),
        validityAfterPortioningDays: 90,
        validityAfterOpeningDays: null,
      }),
    ).toEqual({
      validityDays: null,
      newExpirationDate: null,
      openingValidityDays: null,
    });
  });
});

describe('previewing a portion label', () => {
  it('returns the computed data as pending while the label was not generated', async () => {
    const { getPortion } = setup();

    await expect(
      getPortion.execute('company', 'portion', actor),
    ).resolves.toMatchObject({
      id: null,
      status: 'PENDING',
      source: StockLabelSource.PORTIONING,
      portionId: 'portion',
      quantity: 3,
      originalExpirationDate: '2026-11-10',
      validityDays: 90,
      newExpirationDate: '2027-02-06',
      openingValidityDays: 3,
      copies: null,
      responsible,
    });
  });

  it('returns the saved label once it was generated', async () => {
    const saved = labelRow({
      source: StockLabelSource.PORTIONING,
      companyId: 'company',
      portionId: 'portion',
      lotExitId: null,
      quantity: new Prisma.Decimal(3),
      operationAt: new Date('2026-11-09T02:30:00Z'),
      originalExpirationDate: new Date('2026-11-10T00:00:00Z'),
      validityDays: 90,
      newExpirationDate: new Date('2027-02-06T00:00:00Z'),
      openingValidityDays: 3,
      copies: 2,
    });
    const { getPortion, client } = setup({ existingLabel: saved });

    await expect(
      getPortion.execute('company', 'portion', actor),
    ).resolves.toMatchObject({ id: 'label', status: 'GENERATED', copies: 2 });
    expect(client.stockPortion.findFirst).not.toHaveBeenCalled();
  });

  it('hides a portion that left the stock without a label', async () => {
    const { getPortion } = setup({
      portion: portionRow({ status: StockPortionStatus.CONSUMED }),
    });

    await expect(
      getPortion.execute('company', 'portion', actor),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('generating a label', () => {
  it('locks the portion and saves the label with the operation data and the copies', async () => {
    const { createPortion, client } = setup();

    const result = await createPortion.execute(
      'company',
      'portion',
      { copies: 2 },
      actor,
    );

    expect(client.$queryRaw.mock.calls[0][0].join('')).toContain('FOR UPDATE');
    expect(client.stockLabel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          companyId: 'company',
          source: StockLabelSource.PORTIONING,
          portionId: 'portion',
          lotExitId: null,
          lotId: 'lot',
          productId: 'product',
          quantity: new Prisma.Decimal(3),
          operationAt: new Date('2026-11-09T02:30:00Z'),
          originalExpirationDate: new Date('2026-11-10T00:00:00Z'),
          validityDays: 90,
          newExpirationDate: new Date('2027-02-06T00:00:00Z'),
          openingValidityDays: 3,
          copies: 2,
          responsibleId: 'employee',
          createdById: 'employee',
        },
      }),
    );
    expect(result).toMatchObject({ status: 'GENERATED', copies: 2 });
  });

  it('saves an opening label from a lot exit with the opening validity', async () => {
    const { createLotExit, client } = setup();

    await createLotExit.execute('company', 'exit', { copies: 1 }, actor);

    expect(client.stockLabel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          source: StockLabelSource.OPENING,
          portionId: null,
          lotExitId: 'exit',
          quantity: new Prisma.Decimal(2.5),
          validityDays: 3,
          newExpirationDate: new Date('2026-11-12T00:00:00Z'),
          openingValidityDays: null,
        }),
      }),
    );
  });

  it('refuses a second label for the same operation', async () => {
    const { createPortion, client } = setup({ existingLabel: { id: 'label' } });

    await expect(
      createPortion.execute('company', 'portion', { copies: 1 }, actor),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(client.stockLabel.create).not.toHaveBeenCalled();
  });

  it('turns a concurrent duplicate into a conflict', async () => {
    const { createLotExit } = setup({
      createError: new Prisma.PrismaClientKnownRequestError('duplicated', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    });

    await expect(
      createLotExit.execute('company', 'exit', { copies: 1 }, actor),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('refuses a portion that already left the stock', async () => {
    const { createPortion } = setup({
      portion: portionRow({ status: StockPortionStatus.CONSUMED }),
    });

    await expect(
      createPortion.execute('company', 'portion', { copies: 1 }, actor),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('answers 404 for an operation outside the company', async () => {
    const { createPortion } = setup({ locked: [] });

    await expect(
      createPortion.execute('company', 'portion', { copies: 1 }, actor),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it.each([0, 51, 1.5, 'two'])('rejects %p copies', async (copies) => {
    const dto = plainToInstance(CreateStockLabelDto, { copies });
    expect(await validate(dto)).not.toHaveLength(0);
  });

  it('accepts between 1 and 50 copies', async () => {
    for (const copies of [1, 50]) {
      const dto = plainToInstance(CreateStockLabelDto, { copies });
      expect(await validate(dto)).toHaveLength(0);
    }
  });
});
