import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TokenPayload } from '../../../../common/auth/jwt.service';
import { PrismaService } from '../../../../common/database/prisma.service';
import { ensureStockCompanyAccess } from '../../../stock-lots/access';
import { CreateStockLabelDto } from '../../dto';
import { rethrowDuplicatedStockLabel } from '../../errors';
import { findPendingLotExitLabel } from '../../pending';
import {
  presentStockLabel,
  StockLabelResponse,
  stockLabelInclude,
  toStockLabelCreateData,
} from '../../presenter';

@Injectable()
export class CreateStockLotExitLabelUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    companyId: string,
    lotExitId: string,
    dto: CreateStockLabelDto,
    actor: TokenPayload,
  ): Promise<StockLabelResponse> {
    await ensureStockCompanyAccess(this.prisma, companyId, actor);

    return this.prisma
      .$transaction(async (tx) => {
        const [locked] = await tx.$queryRaw<{ id: string }[]>`
          SELECT e.id
          FROM stock_lot_exits e
          WHERE e.id = ${lotExitId}::uuid
            AND e.company_id = ${companyId}::uuid
          FOR UPDATE OF e
        `;

        if (!locked) {
          throw new NotFoundException('Saída de lote não encontrada');
        }

        const existing = await tx.stockLabel.findUnique({
          where: { lotExitId },
          select: { id: true },
        });

        if (existing) {
          throw new ConflictException(
            'A etiqueta desta saída de lote já foi gerada',
          );
        }

        const pending = await findPendingLotExitLabel(tx, companyId, lotExitId);

        if (!pending) {
          throw new NotFoundException('Saída de lote não encontrada');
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
