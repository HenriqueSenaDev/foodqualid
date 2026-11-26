import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../common/database/prisma.service';

/**
 * Exclusão lógica do relatório mensal e do arquivo associado.
 *
 * Segue o padrão do projeto (deletedAt): relatório e registro do arquivo são
 * marcados como excluídos na mesma transação, então ou os dois mudam ou nenhum.
 * O objeto no storage é mantido, como nos demais domínios; o storage só é
 * apagado fisicamente para desfazer uploads que não chegaram ao banco.
 */
@Injectable()
export class DeleteMonthlyReportUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    companyId: string,
    reportId: string,
    consultantId: string,
  ): Promise<void> {
    const company = await this.prisma.company.findFirst({
      where: {
        id: companyId,
        consultantId,
        deletedAt: null,
      },
      select: { id: true },
    });

    if (!company) {
      throw new NotFoundException('Empresa não encontrada');
    }

    const report = await this.prisma.monthlyReport.findFirst({
      where: {
        id: reportId,
        companyId,
        deletedAt: null,
      },
      select: { id: true, storageFileId: true },
    });

    if (!report) {
      throw new NotFoundException('Relatório não encontrado');
    }

    const deletedAt = new Date();

    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.monthlyReport.updateMany({
        where: { id: report.id, companyId, deletedAt: null },
        data: { deletedAt },
      });

      // Outra requisição excluiu o relatório entre a busca e a transação.
      if (count === 0) {
        throw new NotFoundException('Relatório não encontrado');
      }

      await tx.storageFile.updateMany({
        where: { id: report.storageFileId, deletedAt: null },
        data: { deletedAt },
      });
    });
  }
}