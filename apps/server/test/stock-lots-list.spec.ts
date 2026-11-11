import 'reflect-metadata';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ProductGroup, UserRole } from '@prisma/client';
import { PrismaService } from '../src/common/database/prisma.service';
import { ListStockLotsUseCase } from '../src/domain/stock-lots/use-cases/list/use-case';

const actor = { sub: 'employee', email: 'employee@example.com', role: UserRole.EMPLOYEE };

function setup(company: object | null = { id: 'company' }) {
  const prisma = {
    company: { findFirst: jest.fn().mockResolvedValue(company) },
    stockLot: { findMany: jest.fn().mockResolvedValue([]) },
  };
  return { prisma, useCase: new ListStockLotsUseCase(prisma as unknown as PrismaService) };
}

describe('stock lot listing filters', () => {
  it('defaults to nearest expiration and excludes unavailable and deleted products', async () => {
    const { prisma, useCase } = setup();
    await useCase.execute('company', actor);
    expect(prisma.stockLot.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ companyId: 'company', availableQuantity: { gt: expect.anything() }, product: { deletedAt: null } }),
      orderBy: [{ originalExpirationDate: 'asc' }, { enteredAt: 'asc' }],
    }));
  });

  it('applies the selected group and furthest expiration order', async () => {
    const { prisma, useCase } = setup();
    await useCase.execute('company', actor, { group: ProductGroup.MEAT, expirationOrder: 'desc' });
    expect(prisma.stockLot.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ companyId: 'company', product: { deletedAt: null, group: ProductGroup.MEAT } }),
      orderBy: [{ originalExpirationDate: 'desc' }, { enteredAt: 'asc' }],
    }));
  });

  it('does not query lots when company access is denied', async () => {
    const { prisma, useCase } = setup(null);
    await expect(useCase.execute('other-company', actor)).rejects.toThrow(NotFoundException);
    await expect(useCase.execute('company', { ...actor, role: UserRole.CONSULTANT })).rejects.toThrow(ForbiddenException);
    expect(prisma.stockLot.findMany).not.toHaveBeenCalled();
  });
});
