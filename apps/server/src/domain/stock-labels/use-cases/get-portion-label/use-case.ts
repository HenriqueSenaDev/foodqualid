import { Injectable, NotFoundException } from '@nestjs/common';
import { StockPortionStatus } from '@prisma/client';
import { TokenPayload } from '../../../../common/auth/jwt.service';
import { PrismaService } from '../../../../common/database/prisma.service';
import { ensureStockCompanyAccess } from '../../../stock-lots/access';
import { findPendingPortionLabel } from '../../pending';
import {
  presentPendingStockLabel,
  presentStockLabel,
  StockLabelResponse,
  stockLabelInclude,
} from '../../presenter';

@Injectable()
export class GetStockPortionLabelUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    companyId: string,
    portionId: string,
    actor: TokenPayload,
  ): Promise<StockLabelResponse> {
    await ensureStockCompanyAccess(this.prisma, companyId, actor);

    const label = await this.prisma.stockLabel.findFirst({
      where: { portionId, companyId },
      include: stockLabelInclude,
    });

    if (label) {
      return presentStockLabel(label);
    }

    const pending = await findPendingPortionLabel(
      this.prisma,
      companyId,
      portionId,
    );

    if (!pending || pending.portionStatus !== StockPortionStatus.AVAILABLE) {
      throw new NotFoundException('Porção não encontrada');
    }

    return presentPendingStockLabel(pending);
  }
}
