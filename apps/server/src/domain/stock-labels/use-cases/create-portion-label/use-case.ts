import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { StockPortionStatus } from '@prisma/client';
import { TokenPayload } from '../../../../common/auth/jwt.service';
import { PrismaService } from '../../../../common/database/prisma.service';
import { ensureStockCompanyAccess } from '../../../stock-lots/access';
import { CreateStockLabelDto } from '../../dto';
import { rethrowDuplicatedStockLabel } from '../../errors';
import { findPendingPortionLabel } from '../../pending';
import {
  presentStockLabel,
  StockLabelResponse,
  stockLabelInclude,
  toStockLabelCreateData,
} from '../../presenter';

@Injectable()
export class CreateStockPortionLabelUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    companyId: string,
    portionId: string,
    dto: CreateStockLabelDto,
    actor: TokenPayload,
  ): Promise<StockLabelResponse> {
    await ensureStockCompanyAccess(this.prisma, companyId, actor);

    return this.prisma
      .$transaction(async (tx) => {
        const [locked] = await tx.$queryRaw<{ id: string }[]>`
          SELECT sp.id
          FROM stock_portions sp
          WHERE sp.id = ${portionId}::uuid
            AND sp.company_id = ${companyId}::uuid
          FOR UPDATE OF sp
        `;

        if (!locked) {
          throw new NotFoundException('Porção não encontrada');
        }

        const existing = await tx.stockLabel.findUnique({
          where: { portionId },
          select: { id: true },
        });

        if (existing) {
          throw new ConflictException('A etiqueta desta porção já foi gerada');
        }

        const pending = await findPendingPortionLabel(tx, companyId, portionId);

        if (!pending) {
          throw new NotFoundException('Porção não encontrada');
        }

        if (pending.portionStatus !== StockPortionStatus.AVAILABLE) {
          throw new ConflictException('A porção já saiu do estoque');
        }

        const label = await tx.stockLabel.create({
          data: toStockLabelCreateData(pending, dto.copies, actor.sub),
          include: stockLabelInclude,
        });

        return presentStockLabel(label);
      })
      .catch(rethrowDuplicatedStockLabel);
  }
}
