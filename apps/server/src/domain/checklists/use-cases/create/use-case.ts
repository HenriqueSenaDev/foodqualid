import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../../../common/database/prisma.service';
import { StorageService } from '../../../../shared/storage/storage.service';
import { CreateChecklistDto } from './dto';
import { assertValidChecklistPhotos, checklistPhotoKey } from './photo';

export interface CreateChecklistResponse {
  id: string;
  companyId: string;
  createdAt: Date;
}

@Injectable()
export class CreateChecklistUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async execute(
    companyId: string,
    consultantId: string,
    dto: CreateChecklistDto,
    photos: Express.Multer.File[] = [],
  ): Promise<CreateChecklistResponse> {
    const company = await this.prisma.company.findFirst({
      where: { id: companyId, consultantId, deletedAt: null },
      select: { id: true },
    });

    if (!company) {
      throw new NotFoundException('Empresa não encontrada');
    }

    const items = await this.prisma.checklistCategoryItem.findMany({
      where: {
        deletedAt: null,
        category: { companyId, deletedAt: null },
      },
      select: { id: true },
    });

    const expectedIds = new Set(items.map((item) => item.id));
    const answeredIds = new Set(dto.answers.map((answer) => answer.itemId));

    const hasUnknownItem = dto.answers.some(
      (answer) => !expectedIds.has(answer.itemId),
    );
    const hasDuplicatedItem = answeredIds.size !== dto.answers.length;
    const hasMissingItem = [...expectedIds].some((id) => !answeredIds.has(id));

    if (hasUnknownItem || hasDuplicatedItem || hasMissingItem) {
      throw new BadRequestException(
        'Responda todos os itens das categorias da empresa',
      );
    }

    assertValidChecklistPhotos(dto.answers, photos);

    const uploadedKeys: string[] = [];

    try {
      const keysByPhotoIndex = new Map<number, string>();

      for (const [index, photo] of photos.entries()) {
        const key = checklistPhotoKey(companyId, photo.mimetype);
        await this.storage.uploadFile({
          key,
          body: photo.buffer,
          contentType: photo.mimetype,
        });
        uploadedKeys.push(key);
        keysByPhotoIndex.set(index, key);
      }

      return await this.prisma.checklist.create({
        data: {
          companyId,
          answers: {
            create: dto.answers.map((answer) => {
              const photoKey =
                answer.photoIndex === undefined
                  ? undefined
                  : keysByPhotoIndex.get(answer.photoIndex);
              const photo =
                answer.photoIndex === undefined ? undefined : photos[answer.photoIndex];

              return {
                item: { connect: { id: answer.itemId } },
                type: answer.type,
                notes: answer.notes?.trim() || null,
                ...(photoKey && photo
                  ? {
                      storageFile: {
                        create: {
                          externalId: photoKey,
                          mimetype: photo.mimetype,
                          size: photo.size,
                        },
                      },
                    }
                  : {}),
              };
            }),
          },
        },
        select: { id: true, companyId: true, createdAt: true },
      });
    } catch (error) {
      await Promise.allSettled(
        uploadedKeys.map((key) => this.storage.deleteFile(key)),
      );
      throw error;
    }
  }
}
