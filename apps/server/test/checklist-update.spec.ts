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
import { UpdateChecklistController } from '../src/domain/checklists/use-cases/update/controller';
import {
  UpdateChecklistAnswerDto,
  UpdateChecklistDto,
} from '../src/domain/checklists/use-cases/update/dto';
import { UpdateChecklistUseCase } from '../src/domain/checklists/use-cases/update/use-case';

const companyId = '5f0f3b1e-0000-4000-8000-000000000001';
const checklistId = '5f0f3b1e-0000-4000-8000-0000000000c1';
const consultantId = 'consultant-id';
const itemA = '5f0f3b1e-0000-4000-8000-0000000000a1';
const itemB = '5f0f3b1e-0000-4000-8000-0000000000b2';
const inspectionAt = new Date('2026-10-14T14:30:00.000Z');

type StoredAnswer = {
  id: string;
  itemId: string;
  type: ChecklistAnswerType;
  notes: string | null;
  storageFileId: string | null;
};

function setup(
  options: {
    company?: object | null;
    checklist?: { id: string; answers: StoredAnswer[] } | null;
  } = {},
) {
  const tx = {
    checklistCategoryItemAnswer: {
      update: jest.fn().mockResolvedValue({ id: 'answer' }),
    },
    storageFile: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
    checklist: {
      update: jest.fn().mockImplementation(({ data }) =>
        Promise.resolve({
          id: checklistId,
          companyId,
          createdAt: inspectionAt,
          updatedAt: data.updatedAt,
        }),
      ),
    },
  };
  const prisma = {
    company: {
      findFirst: jest
        .fn()
        .mockResolvedValue('company' in options ? options.company : { id: companyId }),
    },
    checklist: {
      findFirst: jest.fn().mockResolvedValue(
        'checklist' in options
          ? options.checklist
          : {
              id: checklistId,
              answers: [
                {
                  id: 'answer-a',
                  itemId: itemA,
                  type: ChecklistAnswerType.NON_COMPLIANT,
                  notes: 'Bancada suja',
                  storageFileId: 'old-file',
                },
                {
                  id: 'answer-b',
                  itemId: itemB,
                  type: ChecklistAnswerType.NON_COMPLIANT,
                  notes: null,
                  storageFileId: null,
                },
              ],
            },
      ),
    },
    checklistCategory: { create: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
    checklistCategoryItem: { create: jest.fn(), update: jest.fn(), updateMany: jest.fn() },
    $transaction: jest.fn((callback: (client: typeof tx) => unknown) => callback(tx)),
  };
  const storage = {
    uploadFile: jest.fn().mockResolvedValue(undefined),
    deleteFile: jest.fn().mockResolvedValue(undefined),
  };
  return {
    prisma,
    tx,
    storage,
    useCase: new UpdateChecklistUseCase(
      prisma as unknown as PrismaService,
      storage as unknown as StorageService,
    ),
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

const change = (
  itemId: string,
  fields: Omit<UpdateChecklistAnswerDto, 'itemId'>,
): UpdateChecklistAnswerDto => ({ itemId, ...fields });

describe('editar checklist preenchido', () => {
  it('atualiza resposta e observação sem tocar na data da inspeção', async () => {
    const { tx, useCase } = setup();

    const result = await useCase.execute(companyId, checklistId, consultantId, {
      answers: [
        change(itemA, { type: ChecklistAnswerType.NON_COMPLIANT, notes: ' piso molhado ' }),
        change(itemB, { notes: null }),
      ],
    });

    expect(tx.checklistCategoryItemAnswer.update).toHaveBeenNthCalledWith(1, {
      where: { id: 'answer-a' },
      data: { type: 'NON_COMPLIANT', notes: 'piso molhado' },
      select: { id: true },
    });
    expect(tx.checklistCategoryItemAnswer.update).toHaveBeenNthCalledWith(2, {
      where: { id: 'answer-b' },
      data: { notes: null },
      select: { id: true },
    });

    const checklistUpdate = tx.checklist.update.mock.calls[0][0];
    expect(Object.keys(checklistUpdate.data)).toEqual(['updatedAt']);
    expect(result.createdAt).toBe(inspectionAt);
  });

  it('nunca altera o item vinculado nem o cadastro de categorias (snapshot)', async () => {
    const { prisma, tx, useCase } = setup();

    await useCase.execute(companyId, checklistId, consultantId, {
      answers: [change(itemA, { type: ChecklistAnswerType.COMPLIANT })],
    });

    for (const [args] of tx.checklistCategoryItemAnswer.update.mock.calls) {
      expect(args.data).not.toHaveProperty('item');
      expect(args.data).not.toHaveProperty('itemId');
      expect(args.data).not.toHaveProperty('createdAt');
    }
    for (const model of [prisma.checklistCategory, prisma.checklistCategoryItem]) {
      expect(model.create).not.toHaveBeenCalled();
      expect(model.update).not.toHaveBeenCalled();
      expect(model.updateMany).not.toHaveBeenCalled();
    }
  });

  it('valida os itens contra as respostas do checklist e não contra o cadastro atual', async () => {
    const { prisma, useCase } = setup();
    const itemAtual = '5f0f3b1e-0000-4000-8000-0000000000d4';

    await expect(
      useCase.execute(companyId, checklistId, consultantId, {
        answers: [change(itemAtual, { type: ChecklistAnswerType.COMPLIANT })],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    await expect(
      useCase.execute(companyId, checklistId, consultantId, {
        answers: [
          change(itemA, { type: ChecklistAnswerType.COMPLIANT }),
          change(itemA, { notes: 'repetido' }),
        ],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(prisma.checklist.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: checklistId, companyId } }),
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejeita resposta sem alteração e foto enviada junto com remoção', async () => {
    const { prisma, useCase } = setup();

    for (const answers of [
      [{ itemId: itemA }],
      [change(itemA, { photoIndex: 0, removePhoto: true })],
    ]) {
      await expect(
        useCase.execute(companyId, checklistId, consultantId, { answers }, [photo()]),
      ).rejects.toBeInstanceOf(BadRequestException);
    }
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('substitui a foto e exclui logicamente o arquivo anterior sem apagar do storage', async () => {
    const { tx, storage, useCase } = setup();

    await useCase.execute(
      companyId,
      checklistId,
      consultantId,
      { answers: [change(itemA, { photoIndex: 0 })] },
      [photo()],
    );

    const uploaded = storage.uploadFile.mock.calls[0][0];
    expect(uploaded.key).toMatch(new RegExp(`^checklists/${companyId}/[0-9a-f-]+\\.jpg$`));
    expect(tx.checklistCategoryItemAnswer.update).toHaveBeenCalledWith({
      where: { id: 'answer-a' },
      data: {
        storageFile: {
          create: { externalId: uploaded.key, mimetype: 'image/jpeg', size: jpegBuffer.length },
        },
      },
      select: { id: true },
    });
    expect(tx.storageFile.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['old-file'] }, deletedAt: null },
      data: { deletedAt: expect.any(Date) },
    });
    expect(storage.deleteFile).not.toHaveBeenCalled();
  });

  it('remove a foto desvinculando o arquivo', async () => {
    const { tx, useCase } = setup();

    await useCase.execute(companyId, checklistId, consultantId, {
      answers: [
        change(itemA, { type: ChecklistAnswerType.COMPLIANT, notes: null, removePhoto: true }),
      ],
    });

    expect(tx.checklistCategoryItemAnswer.update).toHaveBeenCalledWith({
      where: { id: 'answer-a' },
      data: { type: 'COMPLIANT', notes: null, storageFile: { disconnect: true } },
      select: { id: true },
    });
    expect(tx.storageFile.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: { in: ['old-file'] }, deletedAt: null } }),
    );
  });

  it('apaga do storage as fotos enviadas quando o banco falha', async () => {
    const { tx, storage, useCase } = setup();
    tx.checklistCategoryItemAnswer.update.mockRejectedValue(new Error('falha no banco'));

    await expect(
      useCase.execute(
        companyId,
        checklistId,
        consultantId,
        { answers: [change(itemB, { photoIndex: 0 })] },
        [photo()],
      ),
    ).rejects.toThrow('falha no banco');

    expect(storage.deleteFile).toHaveBeenCalledWith(storage.uploadFile.mock.calls[0][0].key);
  });

  it('ao deixar de ser não conforme, limpa a observação e desvincula a foto salvas', async () => {
    const { tx, useCase } = setup();

    await useCase.execute(companyId, checklistId, consultantId, {
      answers: [change(itemA, { type: ChecklistAnswerType.COMPLIANT })],
    });

    expect(tx.checklistCategoryItemAnswer.update).toHaveBeenCalledWith({
      where: { id: 'answer-a' },
      data: {
        type: 'COMPLIANT',
        notes: null,
        storageFile: { disconnect: true },
      },
      select: { id: true },
    });
    expect(tx.storageFile.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['old-file'] }, deletedAt: null },
      data: { deletedAt: expect.any(Date) },
    });
  });

  it('rejeita observação ou foto em resposta que não é não conforme', async () => {
    const { storage, tx, useCase } = setup();

    await expect(
      useCase.execute(companyId, checklistId, consultantId, {
        answers: [
          change(itemA, {
            type: ChecklistAnswerType.NOT_APPLICABLE,
            notes: 'Não se aplica hoje',
          }),
        ],
      }),
    ).rejects.toThrow(
      new BadRequestException(
        'Observação e foto são permitidas apenas para respostas não conformes',
      ),
    );

    await expect(
      useCase.execute(
        companyId,
        checklistId,
        consultantId,
        {
          answers: [
            change(itemA, { type: ChecklistAnswerType.COMPLIANT, photoIndex: 0 }),
          ],
        },
        [photo()],
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(storage.uploadFile).not.toHaveBeenCalled();
    expect(tx.checklistCategoryItemAnswer.update).not.toHaveBeenCalled();
  });

  it('rejeita foto inválida antes de enviar ao storage', async () => {
    const { storage, useCase } = setup();

    await expect(
      useCase.execute(
        companyId,
        checklistId,
        consultantId,
        { answers: [change(itemA, { photoIndex: 0 })] },
        [photo({ buffer: Buffer.from('nao e imagem') })],
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(storage.uploadFile).not.toHaveBeenCalled();
  });

  it('responde 404 quando a empresa não é da consultora ou o checklist não é da empresa', async () => {
    const semEmpresa = setup({ company: null });
    await expect(
      semEmpresa.useCase.execute(companyId, checklistId, consultantId, {
        answers: [change(itemA, { type: ChecklistAnswerType.COMPLIANT })],
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(semEmpresa.prisma.company.findFirst).toHaveBeenCalledWith({
      where: {
        id: companyId,
        consultantId,
        deletedAt: null,
        consultant: { deletedAt: null },
      },
      select: { id: true },
    });

    const semChecklist = setup({ checklist: null });
    await expect(
      semChecklist.useCase.execute(companyId, checklistId, consultantId, {
        answers: [change(itemA, { type: ChecklistAnswerType.COMPLIANT })],
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('permite a edição apenas para a consultora', () => {
    const { useCase } = setup();
    const controller = new UpdateChecklistController(useCase);

    for (const role of [UserRole.OWNER, UserRole.EMPLOYEE]) {
      expect(() =>
        controller.handle(
          companyId,
          checklistId,
          { answers: [change(itemA, { type: ChecklistAnswerType.COMPLIANT })] },
          undefined,
          { user: { sub: 'user-id', role } } as never,
        ),
      ).toThrow(ForbiddenException);
    }
  });

  it('aceita respostas como texto JSON no multipart e valida os campos', async () => {
    const parsed = plainToInstance(UpdateChecklistDto, {
      answers: JSON.stringify([
        { itemId: itemA, type: 'NON_COMPLIANT', notes: null, photoIndex: 0 },
        { itemId: itemB, removePhoto: true },
      ]),
    });
    expect(await validate(parsed)).toHaveLength(0);
    expect(parsed.answers[0].notes).toBeNull();
    expect(parsed.answers[1].removePhoto).toBe(true);

    for (const answers of [
      JSON.stringify([{ itemId: itemA, type: 'TALVEZ' }]),
      JSON.stringify([{ itemId: itemA, notes: 'x'.repeat(256) }]),
      JSON.stringify([]),
      '{nao e json',
    ]) {
      const invalid = plainToInstance(UpdateChecklistDto, { answers });
      expect(await validate(invalid)).not.toHaveLength(0);
    }
  });
});
