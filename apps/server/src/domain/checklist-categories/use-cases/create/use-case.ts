import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../common/database/prisma.service';
import { CreateChecklistCategoryDto } from './dto';

export interface ChecklistCategoryItemResponse {
  id: string;
  statement: string;
}

export interface CreateChecklistCategoryResponse {
  id: string;
  name: string;
  notes: string | null;
  companyId: string;
  items: ChecklistCategoryItemResponse[];
  createdAt: Date;
}

@Injectable()
export class CreateChecklistCategoryUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    companyId: string,
    consultantId: string,
    dto: CreateChecklistCategoryDto,
  ): Promise<CreateChecklistCategoryResponse> {
    const company = await this.prisma.company.findFirst({
      where: {
        id: companyId,
        consultantId,
        deletedAt: null,
      },
    });

    if (!company) {
      throw new NotFoundException('Empresa não encontrada');
    }

    const category = await this.prisma.checklistCategory.create({
      data: {
        name: dto.name.trim(),
        notes: dto.notes?.trim() || null,
        companyId,
        items: {
          create: dto.items.map((item) => ({
            statement: item.statement.trim(),
          })),
        },
      },
      select: {
        id: true,
        name: true,
        notes: true,
        companyId: true,
        createdAt: true,
        items: {
          select: {
            id: true,
            statement: true,
          },
        },
      },
    });

    return category;
  }
}
