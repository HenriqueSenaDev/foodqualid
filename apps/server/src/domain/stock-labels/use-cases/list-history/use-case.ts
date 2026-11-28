import { Injectable } from '@nestjs/common';
import { TokenPayload } from '../../../../common/auth/jwt.service';
import { PrismaService } from '../../../../common/database/prisma.service';
import { ensureStockCompanyAccess } from '../../../stock-lots/access';
import {
  StockLabelPage,
  StockLabelPageQuery,
  resolveStockLabelPage,
  toStockLabelPage,
} from '../../pagination';
import {
  presentStockLabel,
  StockLabelResponse,
  stockLabelInclude,
} from '../../presenter';

@Injectable()
export class ListStockLabelHistoryUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    companyId: string,
    query: StockLabelPageQuery,
    actor: TokenPayload,
  ): Promise<StockLabelPage<StockLabelResponse>> {
    await ensureStockCompanyAccess(this.prisma, companyId, actor);

    const { page, pageSize, skip } = resolveStockLabelPage(query);

    const labels = await this.prisma.stockLabel.findMany({
      where: { companyId },
      include: stockLabelInclude,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip,
      take: pageSize + 1,
    });

    return toStockLabelPage(labels.map(presentStockLabel), page, pageSize);
  }
}
