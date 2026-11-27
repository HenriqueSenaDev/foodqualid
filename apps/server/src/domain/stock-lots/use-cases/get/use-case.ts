import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { TokenPayload } from '../../../../common/auth/jwt.service';
import { PrismaService } from '../../../../common/database/prisma.service';
import { ensureStockCompanyAccess } from '../../access';
import { presentStockLot, StockLotResponse } from '../../presenter';

@Injectable()
export class GetStockLotUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    companyId: string,
    lotId: string,
    actor: TokenPayload,
  ): Promise<StockLotResponse> {
    await ensureStockCompanyAccess(this.prisma, companyId, actor);

    const lot = await this.prisma.stockLot.findFirst({
      where: {
        id: lotId,
        companyId,
        availableQuantity: { gt: new Prisma.Decimal(0) },
        product: { deletedAt: null },
      },
      include: {
        product: {
          select: { id: true, name: true, group: true, unitOfMeasure: true },
        },
      },
    });

    if (!lot) {
      throw new NotFoundException('Lote não encontrado');
    }

    return presentStockLot(lot);
  }
}
