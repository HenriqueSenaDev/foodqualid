import { Injectable, NotFoundException } from '@nestjs/common';
import { ChecklistAnswerType, Prisma, UserRole } from '@prisma/client';
import { PrismaService } from '../../../../common/database/prisma.service';
import { StorageService } from '../../../../shared/storage/storage.service';

const checklistSelect = {
  id: true,
  createdAt: true,
  answers: {
    select: {
      type: true,
      notes: true,
      storageFile: {
        select: { id: true, externalId: true, mimetype: true, size: true },
      },
      item: {
        select: {
          id: true,
          statement: true,
          createdAt: true,
          category: {
            select: { id: true, name: true, notes: true, createdAt: true },
          },
        },
      },
    },
  },
} satisfies Prisma.ChecklistSelect;

type ChecklistRecord = Prisma.ChecklistGetPayload<{
  select: typeof checklistSelect;
}>;

export interface ChecklistPhotoResponse {
  id: string;
  mimetype: string;
  size: number;
  downloadUrl: string;
}

export interface ChecklistItemResponse {
  id: string;
  statement: string;
  answer: {
    type: ChecklistAnswerType;
    notes: string | null;
    photo: ChecklistPhotoResponse | null;
  };
}

export interface ChecklistCategoryResponse {
  id: string;
  name: string;
  notes: string | null;
  items: ChecklistItemResponse[];
}

export interface GetChecklistResponse {
  id: string;
  createdAt: Date;
  categories: ChecklistCategoryResponse[];
}

@Injectable()
export class GetChecklistUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async execute(
    companyId: string,
    checklistId: string,
    actorId: string,
    role: UserRole,
  ): Promise<GetChecklistResponse> {
    const company = await this.prisma.company.findFirst({
      where: {
        id: companyId,
        deletedAt: null,
        ...(role === UserRole.OWNER
          ? { ownerId: actorId, owner: { deletedAt: null } }
          : { consultantId: actorId, consultant: { deletedAt: null } }),
      },
      select: { id: true },
    });

    if (!company) {
      throw new NotFoundException('Empresa não encontrada');
    }

    const checklist = await this.prisma.checklist.findFirst({
      where: { id: checklistId, companyId },
      select: checklistSelect,
    });

    if (!checklist) {
      throw new NotFoundException('Checklist não encontrado');
    }

    const categories = new Map<
      string,
      ChecklistCategoryResponse & { sortAt: Date }
    >();
    const orderedAnswers = [...checklist.answers].sort(
      (a, b) => a.item.createdAt.getTime() - b.item.createdAt.getTime(),
    );

    for (const answer of orderedAnswers) {
      const category = answer.item.category;
      let entry = categories.get(category.id);
      if (!entry) {
        entry = {
          id: category.id,
          name: category.name,
          notes: category.notes,
          items: [],
          sortAt: category.createdAt,
        };
        categories.set(category.id, entry);
      }

      let photo: ChecklistPhotoResponse | null = null;
      if (answer.storageFile) {
        let downloadUrl = '';
        try {
          const signed = await this.storage.generatePresignedDownloadUrl({
            key: answer.storageFile.externalId,
          });
          downloadUrl = signed.downloadUrl;
        } catch {
          // A missing storage URL should not hide the checklist responses.
        }
        photo = {
          id: answer.storageFile.id,
          mimetype: answer.storageFile.mimetype,
          size: answer.storageFile.size,
          downloadUrl,
        };
      }

      entry.items.push({
        id: answer.item.id,
        statement: answer.item.statement,
        answer: { type: answer.type, notes: answer.notes, photo },
      });
    }

    return {
      id: checklist.id,
      createdAt: checklist.createdAt,
      categories: [...categories.values()]
        .sort((a, b) => a.sortAt.getTime() - b.sortAt.getTime())
        .map(({ sortAt: _sortAt, ...category }) => category),
    };
  }
}
