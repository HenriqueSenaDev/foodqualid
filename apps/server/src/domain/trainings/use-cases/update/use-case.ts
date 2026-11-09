import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, TrainingStatus, UserRole } from '@prisma/client';
import { TokenPayload } from '../../../../common/auth/jwt.service';
import { PrismaService } from '../../../../common/database/prisma.service';
import { StorageService } from '../../../../shared/storage/storage.service';
import { ensurePdfMaterial, uploadMaterial } from '../../material';
import { fromDateOnly, todayInSaoPaulo, toDateOnly } from '../../schedule';
import { GetTrainingUseCase, TrainingDetails } from '../get/use-case';
import { TrainingParticipantFeedbackDto, UpdateTrainingDto } from './dto';

@Injectable()
export class UpdateTrainingUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly getTraining: GetTrainingUseCase,
  ) {}

  async execute(
    companyId: string,
    trainingId: string,
    dto: UpdateTrainingDto,
    file?: Express.Multer.File,
    actor?: TokenPayload,
  ): Promise<TrainingDetails> {
    const training = await this.prisma.training.findFirst({
      where: {
        id: trainingId,
        companyId,
        deletedAt: null,
        company: { deletedAt: null },
      },
      select: { scheduledDate: true, realizedDate: true },
    });

    if (!training) {
      throw new NotFoundException('Treinamento não encontrado');
    }

    if (file && dto.removeMaterial) {
      throw new BadRequestException(
        'Envie um novo material ou remova o atual, não as duas opções',
      );
    }

    const today = todayInSaoPaulo();
    const currentDate = toDateOnly(training.scheduledDate);
    const scheduledDate = dto.scheduledDate ?? currentDate;

    if (
      !dto.realized &&
      scheduledDate !== currentDate &&
      scheduledDate < today
    ) {
      throw new BadRequestException(
        'A data do treinamento não pode estar no passado',
      );
    }

    const employeeIds = dto.realized
      ? await this.ensureFeedbackFromAllEmployees(companyId, dto.participants)
      : [];

    if (file) {
      ensurePdfMaterial(file);
    }

    const key = file
      ? await uploadMaterial(this.storage, companyId, file)
      : null;

    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.training.update({
          where: { id: trainingId },
          data: {
            ...(dto.title !== undefined ? { title: dto.title } : {}),
            scheduledDate: fromDateOnly(scheduledDate),
            status: dto.realized
              ? TrainingStatus.COMPLETED
              : TrainingStatus.SCHEDULED,
            realizedDate: dto.realized
              ? (training.realizedDate ?? fromDateOnly(today))
              : null,
            ...this.materialChange(key, file, dto.removeMaterial),
          },
        });

        if (dto.realized) {
          await tx.trainingParticipant.deleteMany({
            where: { trainingId, employeeId: { in: employeeIds } },
          });
          await tx.trainingParticipant.createMany({
            data: (dto.participants ?? []).map((participant) => ({
              trainingId,
              employeeId: participant.employeeId,
              comment: participant.comment,
            })),
          });
        } else {
          await tx.trainingParticipant.deleteMany({ where: { trainingId } });
        }
      });
    } catch (error) {
      if (key) {
        await this.storage.deleteFile(key).catch(() => undefined);
      }
      throw error;
    }

    const resolvedActor: TokenPayload = actor ?? {
      sub: 'consultant',
      email: '',
      role: UserRole.CONSULTANT,
    };

    return this.getTraining.execute(companyId, trainingId, resolvedActor);
  }

  private async ensureFeedbackFromAllEmployees(
    companyId: string,
    participants: TrainingParticipantFeedbackDto[] = [],
  ): Promise<string[]> {
    const employees = await this.prisma.user.findMany({
      where: { companyId, role: UserRole.EMPLOYEE, deletedAt: null },
      select: { id: true },
    });

    if (employees.length === 0) {
      throw new BadRequestException(
        'A empresa não possui funcionários para avaliar',
      );
    }

    const expectedIds = new Set(employees.map((employee) => employee.id));
    const informedIds = new Set(
      participants.map((participant) => participant.employeeId),
    );

    const hasDuplicate = informedIds.size !== participants.length;
    const hasUnknown = [...informedIds].some((id) => !expectedIds.has(id));
    const hasMissing = [...expectedIds].some((id) => !informedIds.has(id));

    if (hasDuplicate || hasUnknown || hasMissing) {
      throw new BadRequestException(
        'Informe um comentário para cada funcionário ativo da empresa',
      );
    }

    return [...expectedIds];
  }

  private materialChange(
    key: string | null,
    file: Express.Multer.File | undefined,
    removeMaterial: boolean | undefined,
  ): Pick<Prisma.TrainingUpdateInput, 'storageFile'> {
    if (key && file) {
      return {
        storageFile: {
          create: {
            externalId: key,
            mimetype: file.mimetype,
            size: file.size,
          },
        },
      };
    }

    return removeMaterial ? { storageFile: { disconnect: true } } : {};
  }
}
