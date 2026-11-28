import { Injectable, NotFoundException } from '@nestjs/common';
import { TokenPayload } from '../../../../common/auth/jwt.service';
import { PrismaService } from '../../../../common/database/prisma.service';
import { ensureStockCompanyAccess } from '../../../stock-lots/access';
import { findPendingLotExitLabel } from '../../pending';
import {
  presentPendingStockLabel,
  presentStockLabel,
  StockLabelResponse,
  stockLabelInclude,
} from '../../presenter';

@Injectable()
export class GetStockLotExitLabelUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    companyId: string,
    lotExitId: string,
    actor: TokenPayload,
  ): Promise<StockLabelResponse> {
    await ensureStockCompanyAccess(this.prisma, companyId, actor);

    const label = await this.prisma.stockLabel.findFirst({
      where: { lotExitId, companyId },
      include: stockLabelInclude,
    });

    if (label) {
      return presentStockLabel(label);
    }

    const pending = await findPendingLotExitLabel(
      this.prisma,
      companyId,
      lotExitId,
    );

    if (!pending) {
      throw new NotFoundException('Saída de lote não encontrada');
    }

    return presentPendingStockLabel(pending);
  }
}
