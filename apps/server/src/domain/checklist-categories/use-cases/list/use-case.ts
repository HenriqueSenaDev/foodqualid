import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../common/database/prisma.service';

export interface ChecklistCategoryListItem {
  id: string;
  name: string;
  notes: string | null;
  itemsCount: number;
  createdAt: Date;
}

export interface ListChecklistCategoriesResponse {
  companyName: string;
  categories: ChecklistCategoryListItem[];
}

@Injectable()
export class ListChecklistCategoriesUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    companyId: string,
    consultantId: string,
  ): Promise<ListChecklistCategoriesResponse> {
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

    const categories = await this.prisma.checklistCategory.findMany({
      where: {
        companyId,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        notes: true,
        createdAt: true,
        _count: {
          select: {
            items: {
              where: {
                deletedAt: null,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return {
      companyName: company.name,
      categories: categories.map((cat) => ({
        id: cat.id,
        name: cat.name,
        notes: cat.notes,
        itemsCount: cat._count.items,
        createdAt: cat.createdAt,
      })),
    };
  }
}
