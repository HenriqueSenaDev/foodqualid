import 'reflect-metadata';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ChecklistAnswerType, UserRole } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PrismaService } from '../src/common/database/prisma.service';
import { StorageService } from '../src/shared/storage/storage.service';
import { CreateChecklistController } from '../src/domain/checklists/use-cases/create/controller';
import { CreateChecklistDto } from '../src/domain/checklists/use-cases/create/dto';
import { CreateChecklistUseCase } from '../src/domain/checklists/use-cases/create/use-case';
import { ListChecklistsController } from '../src/domain/checklists/use-cases/list/controller';
import { ListChecklistsUseCase } from '../src/domain/checklists/use-cases/list/use-case';
import { GetChecklistController } from '../src/domain/checklists/use-cases/detail/controller';
import { GetChecklistUseCase } from '../src/domain/checklists/use-cases/detail/use-case';

const companyId = '5f0f3b1e-0000-4000-8000-000000000001';
const consultantId = 'consultant-id';
const itemA = '5f0f3b1e-0000-4000-8000-0000000000a1';
const itemB = '5f0f3b1e-0000-4000-8000-0000000000b2';

function setup(options: { company?: object | null; items?: { id: string }[] } = {}) {
  const prisma = {
    company: {
      findFirst: jest
        .fn()
        .mockResolvedValue('company' in options ? options.company : { id: companyId }),
    },
    checklistCategoryItem: {
      findMany: jest.fn().mockResolvedValue(options.items ?? [{ id: itemA }, { id: itemB }]),
    },
    checklist: {
      create: jest.fn().mockResolvedValue({ id: 'checklist-id', companyId, createdAt: new Date() }),
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn().mockResolvedValue(null),
    },
  };
  const storage = {
    uploadFile: jest.fn().mockResolvedValue(undefined),
    deleteFile: jest.fn().mockResolvedValue(undefined),
    generatePresignedDownloadUrl: jest.fn().mockResolvedValue({ downloadUrl: 'https://signed.example/photo' }),
  };
  return {
    prisma,
    storage,
    db: prisma as unknown as PrismaService,
    files: storage as unknown as StorageService,
  };
}

const jpegBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);

const photo = (overrides: Partial<Express.Multer.File> = {}) =>
  ({
    mimetype: 'image/jpeg',
    size: jpegBuffer.length,
    buffer: jpegBuffer,
    ...overrides,
  }) as Express.Multer.File;

const answer = (
  itemId: string,
  type: ChecklistAnswerType = ChecklistAnswerType.COMPLIANT,
  notes?: string,
) => ({
  itemId,
  type,
  notes,
});

const request = (role: UserRole) => ({ user: { sub: consultantId, role } }) as never;

describe('preencher checklist', () => {
  it('salva a resposta de todos os itens com a observação aparada', async () => {
    const { prisma, db, files } = setup();

    await new CreateChecklistUseCase(db, files).execute(companyId, consultantId, {
      answers: [
        answer(itemA, ChecklistAnswerType.NON_COMPLIANT, ' mãos sujas '),
        answer(itemB, ChecklistAnswerType.NOT_APPLICABLE),
      ],
    });

    expect(prisma.checklist.create).toHaveBeenCalledWith({
      data: {
        companyId,
        answers: {
          create: [
            { item: { connect: { id: itemA } }, type: 'NON_COMPLIANT', notes: 'mãos sujas' },
            { item: { connect: { id: itemB } }, type: 'NOT_APPLICABLE', notes: null },
          ],
        },
      },
      select: { id: true, companyId: true, createdAt: true },
    });
  });

  it('rejeita item faltando, repetido ou de outra empresa', async () => {
    const { prisma, db, files } = setup();
    const useCase = new CreateChecklistUseCase(db, files);

    for (const answers of [
      [answer(itemA)],
      [answer(itemA), answer(itemA)],
      [answer(itemA), answer(itemB), answer('5f0f3b1e-0000-4000-8000-0000000000c3')],
    ]) {
      await expect(
        useCase.execute(companyId, consultantId, { answers }),
      ).rejects.toBeInstanceOf(BadRequestException);
    }
    expect(prisma.checklist.create).not.toHaveBeenCalled();
  });

  it('rejeita checklist de empresa sem itens cadastrados', async () => {
    const { db, files } = setup({ items: [] });

    await expect(
      new CreateChecklistUseCase(db, files).execute(companyId, consultantId, {
        answers: [answer(itemA)],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('responde 404 quando a empresa não é do consultor', async () => {
    const { db, files } = setup({ company: null });

    await expect(
      new CreateChecklistUseCase(db, files).execute(companyId, consultantId, {
        answers: [answer(itemA)],
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      new ListChecklistsUseCase(db).execute(companyId, consultantId),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('mantém criação restrita à consultora e leitura negada a funcionários', () => {
    const { db, files } = setup();
    const create = new CreateChecklistController(new CreateChecklistUseCase(db, files));
    const list = new ListChecklistsController(new ListChecklistsUseCase(db));

    for (const role of [UserRole.OWNER, UserRole.EMPLOYEE]) {
      expect(() =>
        create.handle(companyId, { answers: [answer(itemA)] }, undefined, request(role)),
      ).toThrow(ForbiddenException);
    }
    expect(() => list.handle(companyId, request(UserRole.EMPLOYEE))).toThrow(ForbiddenException);
  });

  it('valida o tipo da resposta e exige ao menos uma resposta', async () => {
    const invalid = plainToInstance(CreateChecklistDto, {
      answers: [{ itemId: itemA, type: 'TALVEZ' }],
    });
    expect(await validate(invalid)).not.toHaveLength(0);

    const empty = plainToInstance(CreateChecklistDto, { answers: [] });
    expect(await validate(empty)).not.toHaveLength(0);
  });

  it('envia a foto ao storage e vincula ao item respondido', async () => {
    const { prisma, storage, db, files } = setup();

    await new CreateChecklistUseCase(db, files).execute(
      companyId,
      consultantId,
      {
        answers: [
          { ...answer(itemA, ChecklistAnswerType.NON_COMPLIANT, 'sujo'), photoIndex: 0 },
          answer(itemB),
        ],
      },
      [photo()],
    );

    expect(storage.uploadFile).toHaveBeenCalledTimes(1);
    const uploaded = storage.uploadFile.mock.calls[0][0];
    expect(uploaded.key).toMatch(new RegExp(`^checklists/${companyId}/[0-9a-f-]+\\.jpg$`));
    expect(uploaded.contentType).toBe('image/jpeg');

    const created = prisma.checklist.create.mock.calls[0][0].data.answers.create;
    expect(created[0].storageFile.create).toEqual({
      externalId: uploaded.key,
      mimetype: 'image/jpeg',
      size: jpegBuffer.length,
    });
    expect(created[1].storageFile).toBeUndefined();
  });

  it('rejeita foto que não é imagem de verdade ou de tipo não aceito', async () => {
    const { prisma, storage, db, files } = setup();
    const useCase = new CreateChecklistUseCase(db, files);
    const withPhoto = {
      answers: [{ ...answer(itemA), photoIndex: 0 }, answer(itemB)],
    };

    for (const invalid of [
      photo({ buffer: Buffer.from('isto nao e uma imagem') }),
      photo({ mimetype: 'application/pdf' }),
      photo({ mimetype: 'image/png' }),
    ]) {
      await expect(
        useCase.execute(companyId, consultantId, withPhoto, [invalid]),
      ).rejects.toBeInstanceOf(BadRequestException);
    }
    expect(storage.uploadFile).not.toHaveBeenCalled();
    expect(prisma.checklist.create).not.toHaveBeenCalled();
  });

  it('rejeita foto sem item, item apontando para foto inexistente ou foto repetida', async () => {
    const { storage, db, files } = setup();
    const useCase = new CreateChecklistUseCase(db, files);

    for (const [answers, photos] of [
      [[answer(itemA), answer(itemB)], [photo()]],
      [[{ ...answer(itemA), photoIndex: 1 }, answer(itemB)], [photo()]],
      [[{ ...answer(itemA), photoIndex: 0 }, { ...answer(itemB), photoIndex: 0 }], [photo()]],
    ] as const) {
      await expect(
        useCase.execute(companyId, consultantId, { answers: [...answers] }, [...photos]),
      ).rejects.toBeInstanceOf(BadRequestException);
    }
    expect(storage.uploadFile).not.toHaveBeenCalled();
  });

  it('apaga as fotos enviadas quando o banco falha', async () => {
    const { prisma, storage, db, files } = setup();
    prisma.checklist.create.mockRejectedValue(new Error('falha no banco'));

    await expect(
      new CreateChecklistUseCase(db, files).execute(
        companyId,
        consultantId,
        { answers: [{ ...answer(itemA), photoIndex: 0 }, answer(itemB)] },
        [photo()],
      ),
    ).rejects.toThrow('falha no banco');

    expect(storage.deleteFile).toHaveBeenCalledWith(storage.uploadFile.mock.calls[0][0].key);
  });

  it('aceita as respostas como texto JSON no envio multipart', async () => {
    const parsed = plainToInstance(CreateChecklistDto, {
      answers: JSON.stringify([{ itemId: itemA, type: 'COMPLIANT', photoIndex: 0 }]),
    });
    expect(await validate(parsed)).toHaveLength(0);
    expect(parsed.answers[0].photoIndex).toBe(0);

    const broken = plainToInstance(CreateChecklistDto, { answers: '{nao e json' });
    expect(await validate(broken)).not.toHaveLength(0);
  });

  it('lista o histórico com a quantidade de categorias respondidas', async () => {
    const { prisma, db } = setup();
    const createdAt = new Date();
    prisma.checklist.findMany.mockResolvedValue([
      {
        id: 'checklist-id',
        createdAt,
        answers: [
          { item: { categoryId: 'cat-1' } },
          { item: { categoryId: 'cat-1' } },
          { item: { categoryId: 'cat-2' } },
        ],
      },
    ]);

    await expect(
      new ListChecklistsUseCase(db).execute(companyId, consultantId),
    ).resolves.toEqual([{ id: 'checklist-id', createdAt, categoriesCount: 2 }]);
  });

  it('permite ao proprietário listar apenas a própria empresa', async () => {
    const { prisma, db } = setup();
    const list = new ListChecklistsController(new ListChecklistsUseCase(db));
    const ownerRequest = { user: { sub: 'owner-id', role: UserRole.OWNER } } as never;

    await expect(list.handle(companyId, ownerRequest)).resolves.toEqual([]);
    expect(prisma.company.findFirst).toHaveBeenCalledWith({
      where: {
        id: companyId,
        deletedAt: null,
        ownerId: 'owner-id',
        owner: { deletedAt: null },
      },
      select: { id: true },
    });
    expect(prisma.checklist.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { companyId } }));
  });

  it('retorna o detalhe agrupado e usa URL assinada para a foto', async () => {
    const { prisma, db, files, storage } = setup();
    const checklistCreatedAt = new Date('2026-10-14T14:30:00.000Z');
    const categoryCreatedAt = new Date('2026-10-01T00:00:00.000Z');
    const itemCreatedAt = new Date('2026-10-02T00:00:00.000Z');
    prisma.checklist.findFirst.mockResolvedValue({
      id: 'checklist-id',
      createdAt: checklistCreatedAt,
      answers: [{
        type: ChecklistAnswerType.NON_COMPLIANT,
        notes: 'Higienizar a bancada',
        storageFile: { id: 'file-id', externalId: 'checklists/file.jpg', mimetype: 'image/jpeg', size: 42 },
        item: {
          id: itemA,
          statement: 'A bancada está limpa?',
          createdAt: itemCreatedAt,
          category: { id: 'category-id', name: 'Higiene', notes: null, createdAt: categoryCreatedAt },
        },
      }],
    });

    const detail = new GetChecklistController(new GetChecklistUseCase(db, files));
    await expect(detail.handle(companyId, 'checklist-id', {
      user: { sub: 'owner-id', role: UserRole.OWNER },
    } as never)).resolves.toEqual({
      id: 'checklist-id',
      createdAt: checklistCreatedAt,
      categories: [{
        id: 'category-id',
        name: 'Higiene',
        notes: null,
        items: [{
          id: itemA,
          statement: 'A bancada está limpa?',
          answer: {
            type: ChecklistAnswerType.NON_COMPLIANT,
            notes: 'Higienizar a bancada',
            photo: { id: 'file-id', mimetype: 'image/jpeg', size: 42, downloadUrl: 'https://signed.example/photo' },
          },
        }],
      }],
    });
    expect(storage.generatePresignedDownloadUrl).toHaveBeenCalledWith({ key: 'checklists/file.jpg' });
  });

  it('retorna 404 se a empresa não pertence ao proprietário ou o checklist não existe nela', async () => {
    const { prisma, db, files } = setup({ company: null });
    const useCase = new GetChecklistUseCase(db, files);
    await expect(useCase.execute(companyId, 'checklist-id', 'owner-id', UserRole.OWNER))
      .rejects.toBeInstanceOf(NotFoundException);

    prisma.company.findFirst.mockResolvedValue({ id: companyId });
    await expect(useCase.execute(companyId, 'missing-checklist', 'owner-id', UserRole.OWNER))
      .rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.checklist.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'missing-checklist', companyId },
    }));
  });
});
