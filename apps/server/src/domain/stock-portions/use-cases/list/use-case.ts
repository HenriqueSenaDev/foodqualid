import { Injectable } from '@nestjs/common';
import { Prisma, StockPortionStatus } from '@prisma/client';
import { TokenPayload } from '../../../../common/auth/jwt.service';
import { PrismaService } from '../../../../common/database/prisma.service';
import { ensureStockCompanyAccess } from '../../../stock-lots/access';
import {
  presentStockPortion,
  StockPortionResponse,
  stockPortionInclude,
} from '../../presenter';

@Injectable()
export class ListStockPortionsUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    companyId: string,
    actor: TokenPayload,
  ): Promise<StockPortionResponse[]> {
    await ensureStockCompanyAccess(this.prisma, companyId, actor);

    const portions = await this.prisma.stockPortion.findMany({
      where: {
        companyId,
        status: StockPortionStatus.AVAILABLE,
        availableQuantity: { gt: new Prisma.Decimal(0) },
        product: { deletedAt: null },
      },
      include: stockPortionInclude,
      orderBy: [
        { lot: { originalExpirationDate: 'asc' } },
        { portionedAt: 'asc' },
      ],
    });

    return portions.map(presentStockPortion);
  }
}
