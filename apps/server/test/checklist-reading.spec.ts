import 'reflect-metadata';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { ReadChecklistUseCase } from '../src/domain/checklists/read.controller';
import { ListChecklistsUseCase } from '../src/domain/checklists/use-cases/list/use-case';
import { PrismaService } from '../src/common/database/prisma.service';
import { StorageService } from '../src/shared/storage/storage.service';
const owner = {
  sub: 'owner',
  email: 'owner@test.invalid',
  role: UserRole.OWNER,
};
function setup() {
  const file = { externalId: 'private/photo.png', deletedAt: null };
  const answer = {
    itemId: 'item',
    type: 'NON_COMPLIANT',
    notes: 'Limpar bancada',
    storageFile: file,
    item: {
      statement: 'Bancada limpa?',
      category: { id: 'cat', name: 'Higiene' },
    },
  };
  const prisma = {
    company: {
      findFirst: jest
        .fn()
        .mockResolvedValue({ id: 'company', name: 'Empresa' }),
    },
    checklist: {
      findFirst: jest.fn().mockResolvedValue({
        id: 'check',
        createdAt: new Date(),
        answers: [answer],
      }),
      findMany: jest.fn().mockResolvedValue([]),
    },
  };
  const storage = {
    generatePresignedDownloadUrl: jest.fn().mockResolvedValue({
      downloadUrl: 'https://storage.invalid/signed-photo',
    }),
  };
  return {
    prisma,
    storage,
    answer,
    detail: new ReadChecklistUseCase(
      prisma as unknown as PrismaService,
      storage as unknown as StorageService,
    ),
    list: new ListChecklistsUseCase(prisma as unknown as PrismaService),
  };
}
describe('leitura de checklists', () => {
  it.each([UserRole.OWNER, UserRole.CONSULTANT])(
    'autoriza %s pelo vínculo com a empresa',
    async (role) => {
      const { prisma, detail } = setup();
      await detail.execute('company', 'check', { ...owner, role });
      expect(prisma.company.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: 'company',
            deletedAt: null,
            [role === UserRole.OWNER ? 'ownerId' : 'consultantId']: owner.sub,
          },
        }),
      );
      expect(prisma.checklist.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'check', companyId: 'company' },
          include: expect.objectContaining({
            answers: expect.objectContaining({
              where: {
                item: { deletedAt: null, category: { deletedAt: null } },
              },
            }),
          }),
        }),
      );
    },
  );
  it('retorna respostas, observações e foto assinada, sem inventar PDF', async () => {
    const { detail, storage } = setup();
    const data = await detail.execute('company', 'check', owner);
    expect(data.categories[0].items[0]).toEqual({
      id: 'item',
      statement: 'Bancada limpa?',
      answer: 'NON_COMPLIANT',
      notes: 'Limpar bancada',
      photo: {
        url: 'https://storage.invalid/signed-photo',
        unavailable: false,
      },
    });
    expect(storage.generatePresignedDownloadUrl).toHaveBeenCalledWith({
      key: 'private/photo.png',
    });
    expect(data.report).toEqual({ available: false, url: null });
  });
  it('não assina foto excluída e trata falha do storage sem perder respostas', async () => {
    const { detail, answer, storage } = setup();
    answer.storageFile.deletedAt = new Date() as never;
    expect(
      (await detail.execute('company', 'check', owner)).categories[0].items[0]
        .photo,
    ).toBeNull();
    expect(storage.generatePresignedDownloadUrl).not.toHaveBeenCalled();
    answer.storageFile.deletedAt = null;
    storage.generatePresignedDownloadUrl.mockRejectedValue(
      new Error('storage offline'),
    );
    expect(
      (await detail.execute('company', 'check', owner)).categories[0].items[0]
        .photo,
    ).toEqual({ url: null, unavailable: true });
  });
  it('nega empresa alheia antes de consultar checklist ou assinar arquivos', async () => {
    const { detail, prisma, storage } = setup();
    prisma.company.findFirst.mockResolvedValue(null);
    await expect(detail.execute('other', 'check', owner)).rejects.toThrow(
      NotFoundException,
    );
    expect(prisma.checklist.findFirst).not.toHaveBeenCalled();
    expect(storage.generatePresignedDownloadUrl).not.toHaveBeenCalled();
  });
  it('nega funcionário e checklist fora da empresa', async () => {
    const { detail, list, prisma } = setup();
    await expect(
      detail.execute('company', 'check', { ...owner, role: UserRole.EMPLOYEE }),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      list.execute('company', { ...owner, role: UserRole.EMPLOYEE }),
    ).rejects.toThrow(ForbiddenException);
    prisma.checklist.findFirst.mockResolvedValue(null);
    await expect(
      detail.execute('company', 'foreign-check', owner),
    ).rejects.toThrow(NotFoundException);
  });
});
