import { Injectable, NotFoundException } from '@nestjs/common';
import { TokenPayload } from '../../../../common/auth/jwt.service';
import { PrismaService } from '../../../../common/database/prisma.service';
import { ensureStockCompanyAccess } from '../../../stock-lots/access';
import {
  presentStockLabel,
  StockLabelResponse,
  stockLabelInclude,
} from '../../presenter';

@Injectable()
export class GetStockLabelUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    companyId: string,
    labelId: string,
    actor: TokenPayload,
  ): Promise<StockLabelResponse> {
    await ensureStockCompanyAccess(this.prisma, companyId, actor);

    const label = await this.prisma.stockLabel.findFirst({
      where: { id: labelId, companyId },
      include: stockLabelInclude,
    });

    if (!label) {
      throw new NotFoundException('Etiqueta não encontrada');
    }

    return presentStockLabel(label);
  }
}
