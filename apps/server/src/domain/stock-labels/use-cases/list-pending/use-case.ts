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
  pendingLotExitInclude,
  pendingPortionInclude,
  toPendingLotExitLabel,
  toPendingPortionLabel,
} from '../../pending';
import { presentPendingStockLabel, StockLabelResponse } from '../../presenter';

type PendingRow = { id: string; kind: 'portion' | 'lot-exit' };

@Injectable()
export class ListPendingStockLabelsUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    companyId: string,
    query: StockLabelPageQuery,
    actor: TokenPayload,
  ): Promise<StockLabelPage<StockLabelResponse>> {
    await ensureStockCompanyAccess(this.prisma, companyId, actor);

    const { page, pageSize, skip } = resolveStockLabelPage(query);

    const rows = await this.prisma.$queryRaw<PendingRow[]>`
      SELECT pending.id, pending.kind
      FROM (
        SELECT sp.id, 'portion' AS kind, sp.portioned_at AS operation_at
        FROM stock_portions sp
        LEFT JOIN stock_labels l ON l.portion_id = sp.id
        WHERE sp.company_id = ${companyId}::uuid
          AND sp.status = 'AVAILABLE'
          AND l.id IS NULL
        UNION ALL
        SELECT e.id, 'lot-exit' AS kind, e.exited_at AS operation_at
        FROM stock_lot_exits e
        LEFT JOIN stock_labels l ON l.lot_exit_id = e.id
        WHERE e.company_id = ${companyId}::uuid
          AND l.id IS NULL
      ) pending
      ORDER BY pending.operation_at DESC, pending.id
      LIMIT ${pageSize + 1}
      OFFSET ${skip}
    `;

    const portionIds = rows
      .filter((row) => row.kind === 'portion')
      .map((row) => row.id);
    const lotExitIds = rows
      .filter((row) => row.kind === 'lot-exit')
      .map((row) => row.id);

    const [portions, lotExits] = await Promise.all([
      portionIds.length
        ? this.prisma.stockPortion.findMany({
            where: { id: { in: portionIds } },
            include: pendingPortionInclude,
          })
        : [],
      lotExitIds.length
        ? this.prisma.stockLotExit.findMany({
            where: { id: { in: lotExitIds } },
            include: pendingLotExitInclude,
          })
        : [],
    ]);

    const pendingById = new Map<string, StockLabelResponse>([
      ...portions.map(
        (portion) =>
          [
            portion.id,
            presentPendingStockLabel(toPendingPortionLabel(portion)),
          ] as const,
      ),
      ...lotExits.map(
        (exit) =>
          [
            exit.id,
            presentPendingStockLabel(toPendingLotExitLabel(exit)),
          ] as const,
      ),
    ]);

    const items = rows
      .map((row) => pendingById.get(row.id))
      .filter((item): item is StockLabelResponse => Boolean(item));

    return toStockLabelPage(items, page, pageSize);
  }
}
