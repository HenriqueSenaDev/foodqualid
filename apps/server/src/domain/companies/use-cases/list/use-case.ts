import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../common/database/prisma.service';

export interface CompanyListItem {
  id: string;
  name: string;
  cnpj: string;
  address: string | null;
  archivedAt: Date | null;
  ownerName: string;
  ownerEmail: string;
}

@Injectable()
export class ListCompaniesUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    consultantId: string,
    archived = false,
  ): Promise<CompanyListItem[]> {
    const companies = await this.prisma.company.findMany({
      where: {
        consultantId,
        deletedAt: null,
        archivedAt: archived ? { not: null } : null,
      },
      select: {
        id: true,
        name: true,
        cnpj: true,
        address: true,
        archivedAt: true,
        owner: {
          select: {
            fullName: true,
            email: true,
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });

    return companies.map((company) => ({
      id: company.id,
      name: company.name,
      cnpj: company.cnpj,
      address: company.address,
      archivedAt: company.archivedAt,
      ownerName: company.owner.fullName,
      ownerEmail: company.owner.email,
    }));
  }
}

