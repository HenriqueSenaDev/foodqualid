import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ChecklistAnswerType, Prisma } from '@prisma/client';
import { PrismaService } from '../../../../common/database/prisma.service';
import { StorageService } from '../../../../shared/storage/storage.service';
import {
  assertValidChecklistPhotos,
  checklistPhotoKey,
} from '../create/photo';
import { UpdateChecklistAnswerDto, UpdateChecklistDto } from './dto';

export interface UpdateChecklistResponse {
  id: string;
  companyId: string;
  createdAt: Date;
  updatedAt: Date;
}

function hasChange(answer: UpdateChecklistAnswerDto): boolean {
  return (
    answer.type !== undefined ||
    answer.notes !== undefined ||
    answer.photoIndex !== undefined ||
    answer.removePhoto === true
  );
}

/**
 * Edição de um checklist já preenchido pela Consultora.
 *
 * - Altera só as respostas (tipo, observação e foto) que já existem no
 *   checklist. Os itens válidos são os do snapshot gravado na criação, e não o
 *   cadastro atual de categorias: um item que depois foi editado ou excluído
 *   (versão antiga com deletedAt) continua editável, e itens novos do cadastro
 *   não entram. Tabelas de categorias e itens nunca são escritas aqui.
 * - `createdAt` do checklist (data da inspeção) e o vínculo com a empresa
 *   ficam intactos; só `updatedAt` registra que houve edição.
 * - Foto substituída ou removida: o registro do arquivo é excluído
 *   logicamente (deletedAt) e o objeto no storage é mantido, como nos demais
 *   domínios. O storage só é apagado para desfazer uploads que não chegaram ao
 *   banco.
 */
@Injectable()
export class UpdateChecklistUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async execute(
    companyId: string,
    checklistId: string,
    consultantId: string,
    dto: UpdateChecklistDto,
    photos: Express.Multer.File[] = [],
  ): Promise<UpdateChecklistResponse> {
    const company = await this.prisma.company.findFirst({
      where: {
        id: companyId,
        consultantId,
        deletedAt: null,
        consultant: { deletedAt: null },
      },
      select: { id: true },
    });

    if (!company) {
      throw new NotFoundException('Empresa não encontrada');
    }

    const checklist = await this.prisma.checklist.findFirst({
      where: { id: checklistId, companyId },
      select: {
        id: true,
        answers: {
          select: {
            id: true,
            itemId: true,
            type: true,
            notes: true,
            storageFileId: true,
          },
        },
      },
    });

    if (!checklist) {
      throw new NotFoundException('Checklist não encontrado');
    }

    const answersByItem = new Map(
      checklist.answers.map((answer) => [answer.itemId, answer]),
    );
    const requestedIds = dto.answers.map((answer) => answer.itemId);

    if (
      new Set(requestedIds).size !== requestedIds.length ||
      requestedIds.some((itemId) => !answersByItem.has(itemId))
    ) {
      throw new BadRequestException(
        'Altere apenas itens respondidos neste checklist',
      );
    }

    if (dto.answers.some((answer) => !hasChange(answer))) {
      throw new BadRequestException('Informe a alteração de cada resposta');
    }

    if (
      dto.answers.some(
        (answer) => answer.photoIndex !== undefined && answer.removePhoto,
      )
    ) {
      throw new BadRequestException(
        'Envie uma nova foto ou remova a atual, não as duas ações',
      );
    }

    if (
      dto.answers.some(
        (answer) =>
          (answer.type ?? answersByItem.get(answer.itemId)!.type) !==
            ChecklistAnswerType.NON_COMPLIANT &&
          (answer.photoIndex !== undefined || Boolean(answer.notes?.trim())),
      )
    ) {
      throw new BadRequestException(
        'Observação e foto são permitidas apenas para respostas não conformes',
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

      const editedAt = new Date();

      return await this.prisma.$transaction(async (tx) => {
        const discardedFileIds: string[] = [];

        for (const change of dto.answers) {
          const current = answersByItem.get(change.itemId)!;
          const data: Prisma.ChecklistCategoryItemAnswerUpdateInput = {};

          if (change.type !== undefined) {
            data.type = change.type;
          }

          if (change.notes !== undefined) {
            data.notes = change.notes?.trim() || null;
          }

          if (change.photoIndex !== undefined) {
            const photo = photos[change.photoIndex];
            data.storageFile = {
              create: {
                externalId: keysByPhotoIndex.get(change.photoIndex)!,
                mimetype: photo.mimetype,
                size: photo.size,
              },
            };
          } else if (change.removePhoto && current.storageFileId) {
            data.storageFile = { disconnect: true };
          }

          if (
            (change.type ?? current.type) !== ChecklistAnswerType.NON_COMPLIANT
          ) {
            if (current.notes !== null) {
              data.notes = null;
            }
            if (current.storageFileId) {
              data.storageFile = { disconnect: true };
            }
          }

          if (data.storageFile && current.storageFileId) {
            discardedFileIds.push(current.storageFileId);
          }

          if (Object.keys(data).length === 0) {
            continue;
          }

          await tx.checklistCategoryItemAnswer.update({
            where: { id: current.id },
            data,
            select: { id: true },
          });
        }

        if (discardedFileIds.length > 0) {
          await tx.storageFile.updateMany({
            where: { id: { in: discardedFileIds }, deletedAt: null },
            data: { deletedAt: editedAt },
          });
        }

        return tx.checklist.update({
          where: { id: checklist.id },
          data: { updatedAt: editedAt },
          select: { id: true, companyId: true, createdAt: true, updatedAt: true },
        });
      });
    } catch (error) {
      await Promise.allSettled(
        uploadedKeys.map((key) => this.storage.deleteFile(key)),
      );
      throw error;
    }
  }
}
