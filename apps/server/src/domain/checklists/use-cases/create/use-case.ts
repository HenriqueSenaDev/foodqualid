import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../common/database/prisma.service';
import { CreateChecklistDto } from './dto';

export interface CreateChecklistResponse {
  id: string;
  companyId: string;
  createdAt: Date;
}

@Injectable()
export class CreateChecklistUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    companyId: string,
    consultantId: string,
    dto: CreateChecklistDto,
  ): Promise<CreateChecklistResponse> {
    const company = await this.prisma.company.findFirst({
      where: { id: companyId, consultantId, deletedAt: null },
      select: { id: true },
    });

    if (!company) {
      throw new NotFoundException('Empresa não encontrada');
    }

    const items = await this.prisma.checklistCategoryItem.findMany({
      where: {
        deletedAt: null,
        category: { companyId, deletedAt: null },
      },
      select: { id: true },
    });

    const expectedIds = new Set(items.map((item) => item.id));
    const answeredIds = new Set(dto.answers.map((answer) => answer.itemId));

    const hasUnknownItem = dto.answers.some(
      (answer) => !expectedIds.has(answer.itemId),
    );
    const hasDuplicatedItem = answeredIds.size !== dto.answers.length;
    const hasMissingItem = [...expectedIds].some((id) => !answeredIds.has(id));

    if (hasUnknownItem || hasDuplicatedItem || hasMissingItem) {
      throw new BadRequestException(
        'Responda todos os itens das categorias da empresa',
      );
    }

    return this.prisma.checklist.create({
      data: {
        companyId,
        answers: {
          create: dto.answers.map((answer) => ({
            itemId: answer.itemId,
            type: answer.type,
            notes: answer.notes?.trim() || null,
          })),
        },
      },
      select: { id: true, companyId: true, createdAt: true },
    });
  }
}
