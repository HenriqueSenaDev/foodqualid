import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../common/database/prisma.service';

@Injectable()
export class DeleteChecklistCategoryUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(companyId: string, consultantId: string, categoryId: string) {
    await this.prisma.$transaction(async (tx) => {
      const category = await tx.checklistCategory.findFirst({
        where: {
          id: categoryId,
          companyId,
          deletedAt: null,
          company: { consultantId, deletedAt: null },
        },
        select: { id: true },
      });
      if (!category) throw new NotFoundException('Categoria não encontrada');

      const now = new Date();
      await tx.checklistCategoryItem.updateMany({
        where: { categoryId, deletedAt: null },
        data: { deletedAt: now },
      });
      await tx.checklistCategory.update({
        where: { id: categoryId },
        data: { deletedAt: now },
      });
    });
  }
}
