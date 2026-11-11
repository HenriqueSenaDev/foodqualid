import { Injectable } from '@nestjs/common';
import { Prisma, ProductGroup } from '@prisma/client';
import { TokenPayload } from '../../../../common/auth/jwt.service';
import { PrismaService } from '../../../../common/database/prisma.service';
import { ensureStockCompanyAccess } from '../../access';
import { presentStockLot, StockLotResponse } from '../../presenter';

@Injectable()
export class ListStockLotsUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    companyId: string,
    actor: TokenPayload,
    filters: { group?: ProductGroup; expirationOrder?: 'asc' | 'desc' } = {},
  ): Promise<StockLotResponse[]> {
    await ensureStockCompanyAccess(this.prisma, companyId, actor);

    const lots = await this.prisma.stockLot.findMany({
      where: {
        companyId,
        availableQuantity: { gt: new Prisma.Decimal(0) },
        product: { deletedAt: null, ...(filters.group ? { group: filters.group } : {}) },
      },
      include: {
        product: {
          select: { id: true, name: true, group: true, unitOfMeasure: true },
        },
      },
      orderBy: [{ originalExpirationDate: filters.expirationOrder ?? 'asc' }, { enteredAt: 'asc' }],
    });

    return lots.map(presentStockLot);
  }
}
