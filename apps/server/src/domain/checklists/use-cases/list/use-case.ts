import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../common/database/prisma.service';

import { TokenPayload } from '../../../../common/auth/jwt.service';
import { requireChecklistCompany, visibleAnswer } from '../../read-access';

export interface ChecklistHistoryItem {
  id: string;
  createdAt: Date;
  categoriesCount: number;
}

@Injectable()
export class ListChecklistsUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    companyId: string,
    actor: TokenPayload,
  ): Promise<ChecklistHistoryItem[]> {
    await requireChecklistCompany(this.prisma, companyId, actor);

    const checklists = await this.prisma.checklist.findMany({
      where: { companyId },
      select: {
        id: true,
        createdAt: true,
        answers: {
          where: visibleAnswer,
          select: { item: { select: { categoryId: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return checklists.map((checklist) => ({
      id: checklist.id,
      createdAt: checklist.createdAt,
      categoriesCount: new Set(
        checklist.answers.map((answer) => answer.item.categoryId),
      ).size,
    }));
  }
}
