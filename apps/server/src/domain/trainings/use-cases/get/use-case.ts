import { Injectable, NotFoundException } from '@nestjs/common';
import { TrainingStatus, UserRole } from '@prisma/client';
import { PrismaService } from '../../../../common/database/prisma.service';
import { StorageService } from '../../../../shared/storage/storage.service';
import {
  getDisplayStatus,
  toDateOnly,
  TrainingDisplayStatus,
} from '../../schedule';

export interface TrainingParticipantDetails {
  employeeId: string;
  name: string;
  jobTitle: string | null;
  comment: string | null;
}

export interface TrainingMaterial {
  id: string;
  size: number;
  mimetype: string;
  downloadUrl: string;
}

export interface TrainingDetails {
  id: string;
  title: string;
  scheduledDate: string;
  realizedDate: string | null;
  status: TrainingStatus;
  displayStatus: TrainingDisplayStatus;
  companyId: string;
  companyName: string;
  material: TrainingMaterial | null;
  participants: TrainingParticipantDetails[];
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class GetTrainingUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async execute(
    companyId: string,
    trainingId: string,
  ): Promise<TrainingDetails> {
    const training = await this.prisma.training.findFirst({
      where: {
        id: trainingId,
        companyId,
        deletedAt: null,
        company: { deletedAt: null },
      },
      include: {
        company: { select: { name: true } },
        storageFile: true,
        participants: { select: { employeeId: true, comment: true } },
      },
    });

    if (!training) {
      throw new NotFoundException('Treinamento não encontrado');
    }

    const employees = await this.prisma.user.findMany({
      where: { companyId, role: UserRole.EMPLOYEE, deletedAt: null },
      select: { id: true, fullName: true, jobTitle: true },
      orderBy: [{ fullName: 'asc' }, { id: 'asc' }],
    });

    const isCompleted = training.status === TrainingStatus.COMPLETED;
    const comments = new Map(
      training.participants.map((participant) => [
        participant.employeeId,
        participant.comment,
      ]),
    );
    const scheduledDate = toDateOnly(training.scheduledDate);

    return {
      id: training.id,
      title: training.title,
      scheduledDate,
      realizedDate: training.realizedDate
        ? toDateOnly(training.realizedDate)
        : null,
      status: training.status,
      displayStatus: getDisplayStatus(training.status, scheduledDate),
      companyId: training.companyId,
      companyName: training.company.name,
      material: await this.presentMaterial(training.storageFile),
      participants: employees.map((employee) => ({
        employeeId: employee.id,
        name: employee.fullName,
        jobTitle: employee.jobTitle,
        comment: isCompleted ? (comments.get(employee.id) ?? null) : null,
      })),
      createdAt: training.createdAt,
      updatedAt: training.updatedAt,
    };
  }

  private async presentMaterial(
    file: {
      id: string;
      externalId: string;
      size: number;
      mimetype: string;
      deletedAt: Date | null;
    } | null,
  ): Promise<TrainingMaterial | null> {
    if (!file || file.deletedAt) {
      return null;
    }

    let downloadUrl = '';

    try {
      ({ downloadUrl } = await this.storage.generatePresignedDownloadUrl({
        key: file.externalId,
      }));
    } catch {
      downloadUrl = '';
    }

    return {
      id: file.id,
      size: file.size,
      mimetype: file.mimetype,
      downloadUrl,
    };
  }
}
