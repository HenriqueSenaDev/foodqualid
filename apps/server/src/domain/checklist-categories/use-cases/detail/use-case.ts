import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../common/database/prisma.service';

@Injectable()
export class GetChecklistCategoryUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(companyId: string, consultantId: string, categoryId: string) {
    const category = await this.prisma.checklistCategory.findFirst({
      where: {
        id: categoryId,
        companyId,
        deletedAt: null,
        company: { consultantId, deletedAt: null },
      },
      select: {
        id: true,
        name: true,
        notes: true,
        createdAt: true,
        items: {
          where: { deletedAt: null },
          select: { id: true, statement: true },
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        },
      },
    });

    if (!category) throw new NotFoundException('Categoria não encontrada');
    return category;
  }
}
