import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../common/database/prisma.service';

export interface CompanyListItem {
  id: string;
  name: string;
  address: string | null;
  archivedAt: Date | null;
}

@Injectable()
export class ListCompaniesUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    consultantId: string,
    archived = false,
  ): Promise<CompanyListItem[]> {
    return this.prisma.company.findMany({
      where: {
        consultantId,
        deletedAt: null,
        archivedAt: archived ? { not: null } : null,
      },
      select: {
        id: true,
        name: true,
        address: true,
        archivedAt: true,
      },
      orderBy: {
        name: 'asc',
      },
    });
  }
}
