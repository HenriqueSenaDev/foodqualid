import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../../common/database/prisma.service';
import { UpdateChecklistCategoryDto } from './dto';

@Injectable()
export class UpdateChecklistCategoryUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    companyId: string,
    consultantId: string,
    categoryId: string,
    dto: UpdateChecklistCategoryDto,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.checklistCategory.findFirst({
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

      if (!current) throw new NotFoundException('Categoria não encontrada');

      const nextName = dto.name === undefined ? current.name : dto.name.trim();
      if (!nextName) throw new BadRequestException('O nome da categoria é obrigatório');

      const requestedItems = dto.items ?? current.items;
      if (requestedItems.length === 0) {
        throw new BadRequestException('A categoria deve ter pelo menos um item');
      }
      if (requestedItems.some((item) => !item.statement.trim())) {
        throw new BadRequestException('O enunciado do item é obrigatório');
      }

      const currentItemIds = new Set(current.items.map((item) => item.id));
      const requestedIds = requestedItems
        .map((item) => item.id)
        .filter((id): id is string => Boolean(id));
      if (
        new Set(requestedIds).size !== requestedIds.length ||
        requestedIds.some((id) => !currentItemIds.has(id))
      ) {
        throw new BadRequestException('A categoria contém um item inválido');
      }

      const nextVersion = await tx.checklistCategory.create({
        data: {
          companyId,
          name: nextName,
          notes: dto.notes === undefined ? current.notes : dto.notes.trim() || null,
          createdAt: current.createdAt,
          items: {
            create: requestedItems.map((item, index) => ({
              statement: item.statement.trim(),
              createdAt: new Date(Date.now() + index),
            })),
          },
        },
        select: {
          id: true,
          name: true,
          notes: true,
          createdAt: true,
          items: {
            select: { id: true, statement: true },
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          },
        },
      });

      const now = new Date();
      await tx.checklistCategoryItem.updateMany({
        where: { categoryId: current.id, deletedAt: null },
        data: { deletedAt: now },
      });
      await tx.checklistCategory.update({
        where: { id: current.id },
        data: { deletedAt: now },
      });

      return nextVersion;
    });
  }
}
