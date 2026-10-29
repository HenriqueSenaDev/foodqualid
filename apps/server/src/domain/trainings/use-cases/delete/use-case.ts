import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../common/database/prisma.service';

@Injectable()
export class DeleteTrainingUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(companyId: string, trainingId: string): Promise<void> {
    const { count } = await this.prisma.training.updateMany({
      where: {
        id: trainingId,
        companyId,
        deletedAt: null,
        company: { deletedAt: null },
      },
      data: { deletedAt: new Date() },
    });

    if (count === 0) {
      throw new NotFoundException('Treinamento não encontrado');
    }
  }
}
