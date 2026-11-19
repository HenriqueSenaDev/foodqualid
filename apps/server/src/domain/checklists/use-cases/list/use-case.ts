import { Injectable, NotFoundException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../../../../common/database/prisma.service';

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
    actorId: string,
    role: UserRole = UserRole.CONSULTANT,
  ): Promise<ChecklistHistoryItem[]> {
    const company = await this.prisma.company.findFirst({
      where: {
        id: companyId,
        deletedAt: null,
        ...(role === UserRole.OWNER
          ? { ownerId: actorId, owner: { deletedAt: null } }
          : { consultantId: actorId, consultant: { deletedAt: null } }),
      },
      select: { id: true },
    });

    if (!company) {
      throw new NotFoundException('Empresa não encontrada');
    }

    const checklists = await this.prisma.checklist.findMany({
      where: { companyId },
      select: {
        id: true,
        createdAt: true,
        answers: { select: { item: { select: { categoryId: true } } } },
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
