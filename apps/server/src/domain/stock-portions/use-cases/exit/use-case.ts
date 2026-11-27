import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, StockPortionStatus } from '@prisma/client';
import { TokenPayload } from '../../../../common/auth/jwt.service';
import { PrismaService } from '../../../../common/database/prisma.service';
import { ensureStockCompanyAccess } from '../../../stock-lots/access';
import {
  presentStockPortion,
  StockPortionResponse,
  stockPortionInclude,
} from '../../presenter';

type LockedPortion = {
  id: string;
  status: StockPortionStatus;
};

@Injectable()
export class ExitStockPortionUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    companyId: string,
    portionId: string,
    actor: TokenPayload,
  ): Promise<StockPortionResponse> {
    await ensureStockCompanyAccess(this.prisma, companyId, actor);

    return this.prisma.$transaction(async (tx) => {
      const [portion] = await tx.$queryRaw<LockedPortion[]>`
        SELECT sp.id, sp.status::text AS status
        FROM stock_portions sp
        JOIN products p ON p.id = sp.product_id
        WHERE sp.id = ${portionId}::uuid
          AND sp.company_id = ${companyId}::uuid
          AND p.deleted_at IS NULL
        FOR UPDATE OF sp
      `;

      if (!portion) {
        throw new NotFoundException('Porção não encontrada');
      }

      if (portion.status !== StockPortionStatus.AVAILABLE) {
        throw new ConflictException('A porção já saiu do estoque');
      }

      const updated = await tx.stockPortion.update({
        where: { id: portion.id },
        data: {
          status: StockPortionStatus.CONSUMED,
          availableQuantity: new Prisma.Decimal(0),
          exitedAt: new Date(),
          exitedById: actor.sub,
        },
        include: stockPortionInclude,
      });

      return presentStockPortion(updated);
    });
  }
}
