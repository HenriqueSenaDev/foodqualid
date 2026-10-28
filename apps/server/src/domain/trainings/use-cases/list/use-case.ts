import { Injectable, NotFoundException } from '@nestjs/common';
import { TrainingStatus, UserRole } from '@prisma/client';
import { PrismaService } from '../../../../common/database/prisma.service';
import {
  getDisplayStatus,
  todayInSaoPaulo,
  toDateOnly,
  TrainingDisplayStatus,
} from '../../schedule';

export interface TrainingListItem {
  id: string;
  title: string;
  scheduledDate: string;
  realizedDate: string | null;
  status: TrainingStatus;
  displayStatus: TrainingDisplayStatus;
  participantsCount: number;
  hasMaterial: boolean;
}

export interface ListTrainingsResponse {
  companyName: string;
  trainings: TrainingListItem[];
}

@Injectable()
export class ListTrainingsUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(companyId: string): Promise<ListTrainingsResponse> {
    const company = await this.prisma.company.findFirst({
      where: { id: companyId, deletedAt: null },
      select: { name: true },
    });

    if (!company) {
      throw new NotFoundException('Empresa não encontrada');
    }

    const [trainings, activeEmployees] = await Promise.all([
      this.prisma.training.findMany({
        where: { companyId, deletedAt: null },
        select: {
          id: true,
          title: true,
          scheduledDate: true,
          realizedDate: true,
          status: true,
          storageFileId: true,
          _count: { select: { participants: true } },
        },
        orderBy: [{ scheduledDate: 'asc' }, { createdAt: 'asc' }],
      }),
      this.prisma.user.count({
        where: { companyId, role: UserRole.EMPLOYEE, deletedAt: null },
      }),
    ]);

    const today = todayInSaoPaulo();

    return {
      companyName: company.name,
      trainings: trainings.map((training) => {
        const scheduledDate = toDateOnly(training.scheduledDate);
        const isCompleted = training.status === TrainingStatus.COMPLETED;

        return {
          id: training.id,
          title: training.title,
          scheduledDate,
          realizedDate: training.realizedDate
            ? toDateOnly(training.realizedDate)
            : null,
          status: training.status,
          displayStatus: getDisplayStatus(
            training.status,
            scheduledDate,
            today,
          ),
          participantsCount: isCompleted
            ? training._count.participants
            : activeEmployees,
          hasMaterial: training.storageFileId !== null,
        };
      }),
    };
  }
}
