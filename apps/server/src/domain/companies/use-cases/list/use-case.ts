import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../common/database/prisma.service';

export interface CompanyListItem {
  id: string;
  name: string;
  address: string | null;
}

@Injectable()
export class ListCompaniesUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(consultantId: string): Promise<CompanyListItem[]> {
    return this.prisma.company.findMany({
      where: {
        consultantId,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        address: true,
      },
      orderBy: {
        name: 'asc',
      },
    });
  }
}
