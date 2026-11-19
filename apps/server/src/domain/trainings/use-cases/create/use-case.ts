import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { TokenPayload } from '../../../../common/auth/jwt.service';
import { PrismaService } from '../../../../common/database/prisma.service';
import { StorageService } from '../../../../shared/storage/storage.service';
import { ensurePdfMaterial, uploadMaterial } from '../../material';
import { fromDateOnly, todayInSaoPaulo } from '../../schedule';
import { GetTrainingUseCase, TrainingDetails } from '../get/use-case';
import { CreateTrainingDto } from './dto';

@Injectable()
export class CreateTrainingUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly getTraining: GetTrainingUseCase,
  ) {}

  async execute(
    companyId: string,
    dto: CreateTrainingDto,
    file?: Express.Multer.File,
    actor?: TokenPayload,
  ): Promise<TrainingDetails> {
    const company = await this.prisma.company.findFirst({
      where: { id: companyId, deletedAt: null },
      select: { id: true },
    });

    if (!company) {
      throw new NotFoundException('Empresa não encontrada');
    }

    if (dto.scheduledDate < todayInSaoPaulo()) {
      throw new BadRequestException(
        'A data do treinamento não pode estar no passado',
      );
    }

    if (file) {
      ensurePdfMaterial(file);
    }

    const key = file
      ? await uploadMaterial(this.storage, companyId, file)
      : null;

    let trainingId: string;

    try {
      const training = await this.prisma.training.create({
        data: {
          title: dto.title,
          scheduledDate: fromDateOnly(dto.scheduledDate),
          company: { connect: { id: companyId } },
          ...(key && file
            ? {
                storageFile: {
                  create: {
                    externalId: key,
                    mimetype: file.mimetype,
                    size: file.size,
                  },
                },
              }
            : {}),
        },
        select: { id: true },
      });
      trainingId = training.id;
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
}
