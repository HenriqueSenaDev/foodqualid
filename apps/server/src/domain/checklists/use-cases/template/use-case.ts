import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../common/database/prisma.service';

export interface ChecklistTemplateCategory {
  id: string;
  name: string;
  items: { id: string; statement: string }[];
}

export interface ChecklistTemplateResponse {
  companyName: string;
  categories: ChecklistTemplateCategory[];
}

@Injectable()
export class GetChecklistTemplateUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    companyId: string,
    consultantId: string,
  ): Promise<ChecklistTemplateResponse> {
    const company = await this.prisma.company.findFirst({
      where: { id: companyId, consultantId, deletedAt: null },
      select: { name: true },
    });

    if (!company) {
      throw new NotFoundException('Empresa não encontrada');
    }

    const categories = await this.prisma.checklistCategory.findMany({
      where: { companyId, deletedAt: null },
      select: {
        id: true,
        name: true,
        items: {
          where: { deletedAt: null },
          select: { id: true, statement: true },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return {
      companyName: company.name,
      categories: categories.filter((category) => category.items.length > 0),
    };
  }
}
