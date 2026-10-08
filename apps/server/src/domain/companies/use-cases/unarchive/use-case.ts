import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../common/database/prisma.service';

@Injectable()
export class UnarchiveCompanyUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(companyId: string, consultantId: string): Promise<void> {
    const company = await this.prisma.company.findFirst({
      where: { id: companyId, consultantId, deletedAt: null },
      select: { id: true, archivedAt: true },
    });

    if (!company) {
      throw new NotFoundException('Empresa não encontrada');
    }

    await this.prisma.company.update({
      where: { id: company.id },
      data: { archivedAt: null },
    });
  }
}
