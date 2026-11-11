import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { TokenPayload } from '../../../../common/auth/jwt.service';
import { PrismaService } from '../../../../common/database/prisma.service';
import { ensureStockCompanyAccess } from '../../access';
import { fromDateOnly, todayInSaoPaulo } from '../../date-only';
import { presentStockLot, StockLotResponse } from '../../presenter';
import { CreateStockLotDto } from './dto';

@Injectable()
export class CreateStockLotUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    companyId: string,
    dto: CreateStockLotDto,
    actor: TokenPayload,
  ): Promise<StockLotResponse> {
    await ensureStockCompanyAccess(this.prisma, companyId, actor);

    if (dto.originalExpirationDate < todayInSaoPaulo()) {
      throw new BadRequestException(
        'A validade original não pode estar no passado',
      );
    }

    const product = await this.prisma.product.findFirst({
      where: { id: dto.productId, companyId, deletedAt: null },
      select: { id: true },
    });

    if (!product) {
      throw new NotFoundException('Produto não encontrado');
    }

    const lot = await this.prisma.stockLot.create({
      data: {
        companyId,
        productId: dto.productId,
        originalQuantity: new Prisma.Decimal(dto.quantity),
        availableQuantity: new Prisma.Decimal(dto.quantity),
        originalExpirationDate: fromDateOnly(dto.originalExpirationDate),
        validityAfterPortioningDays: dto.validityAfterPortioningDays ?? null,
        validityAfterOpeningDays: dto.validityAfterOpeningDays ?? null,
        createdById: actor.sub,
      },
      include: {
        product: {
          select: { id: true, name: true, group: true, unitOfMeasure: true },
        },
      },
    });

    return presentStockLot(lot);
  }
}
