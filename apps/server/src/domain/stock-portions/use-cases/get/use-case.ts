import { Injectable, NotFoundException } from '@nestjs/common';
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
export class GetStockPortionUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    companyId: string,
    portionId: string,
    actor: TokenPayload,
  ): Promise<StockPortionResponse> {
    await ensureStockCompanyAccess(this.prisma, companyId, actor);

    const portion = await this.prisma.stockPortion.findFirst({
      where: {
        id: portionId,
        companyId,
        status: StockPortionStatus.AVAILABLE,
        availableQuantity: { gt: new Prisma.Decimal(0) },
        product: { deletedAt: null },
      },
      include: stockPortionInclude,
    });

    if (!portion) {
      throw new NotFoundException('Porção não encontrada');
    }

    return presentStockPortion(portion);
  }
}
