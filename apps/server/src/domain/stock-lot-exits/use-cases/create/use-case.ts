import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { TokenPayload } from '../../../../common/auth/jwt.service';
import { PrismaService } from '../../../../common/database/prisma.service';
import { ensureStockCompanyAccess } from '../../../stock-lots/access';
import {
  presentStockLotExit,
  StockLotExitResponse,
  stockLotExitInclude,
} from '../../presenter';
import { CreateStockLotExitDto } from './dto';

type LockedLot = {
  id: string;
  productId: string;
  availableQuantity: Prisma.Decimal;
};

@Injectable()
export class CreateStockLotExitUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    companyId: string,
    lotId: string,
    dto: CreateStockLotExitDto,
    actor: TokenPayload,
  ): Promise<StockLotExitResponse> {
    await ensureStockCompanyAccess(this.prisma, companyId, actor);

    const quantity = new Prisma.Decimal(dto.quantity);

    return this.prisma.$transaction(async (tx) => {
      const [lot] = await tx.$queryRaw<LockedLot[]>`
        SELECT l.id, l.product_id AS "productId", l.available_quantity AS "availableQuantity"
        FROM stock_lots l
        JOIN products p ON p.id = l.product_id
        WHERE l.id = ${lotId}::uuid
          AND l.company_id = ${companyId}::uuid
          AND p.deleted_at IS NULL
        FOR UPDATE OF l
      `;

      if (!lot) {
        throw new NotFoundException('Lote não encontrado');
      }

      const available = new Prisma.Decimal(lot.availableQuantity);

      if (available.lte(0)) {
        throw new ConflictException('O lote não possui saldo disponível');
      }

      if (quantity.gt(available)) {
        throw new ConflictException(
          'A quantidade informada é maior que a disponível no lote',
        );
      }

      const remaining = available.minus(quantity);

      await tx.stockLot.update({
        where: { id: lot.id },
        data: { availableQuantity: remaining },
      });

      const exit = await tx.stockLotExit.create({
        data: {
          companyId,
          lotId: lot.id,
          productId: lot.productId,
          quantity,
          remainingQuantity: remaining,
          createdById: actor.sub,
        },
        include: stockLotExitInclude,
      });

      return presentStockLotExit(exit);
    });
  }
}
