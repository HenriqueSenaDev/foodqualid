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
import { CreateChecklistController } from '../src/domain/checklists/use-cases/create/controller';
import { CreateChecklistDto } from '../src/domain/checklists/use-cases/create/dto';
import { CreateChecklistUseCase } from '../src/domain/checklists/use-cases/create/use-case';
import { ListChecklistsController } from '../src/domain/checklists/use-cases/list/controller';
import { ListChecklistsUseCase } from '../src/domain/checklists/use-cases/list/use-case';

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
    },
  };
  return { prisma, db: prisma as unknown as PrismaService };
}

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
    const { prisma, db } = setup();

    await new CreateChecklistUseCase(db).execute(companyId, consultantId, {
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
            { itemId: itemA, type: 'NON_COMPLIANT', notes: 'mãos sujas' },
            { itemId: itemB, type: 'NOT_APPLICABLE', notes: null },
          ],
        },
      },
      select: { id: true, companyId: true, createdAt: true },
    });
  });

  it('rejeita item faltando, repetido ou de outra empresa', async () => {
    const { prisma, db } = setup();
    const useCase = new CreateChecklistUseCase(db);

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
    const { db } = setup({ items: [] });

    await expect(
      new CreateChecklistUseCase(db).execute(companyId, consultantId, {
        answers: [answer(itemA)],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('responde 404 quando a empresa não é do consultor', async () => {
    const { db } = setup({ company: null });

    await expect(
      new CreateChecklistUseCase(db).execute(companyId, consultantId, {
        answers: [answer(itemA)],
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      new ListChecklistsUseCase(db).execute(companyId, consultantId),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('responde 403 para quem não é consultor', () => {
    const { db } = setup();
    const create = new CreateChecklistController(new CreateChecklistUseCase(db));
    const list = new ListChecklistsController(new ListChecklistsUseCase(db));

    for (const role of [UserRole.OWNER, UserRole.EMPLOYEE]) {
      expect(() =>
        create.handle(companyId, { answers: [answer(itemA)] }, request(role)),
      ).toThrow(ForbiddenException);
      expect(() => list.handle(companyId, request(role))).toThrow(ForbiddenException);
    }
  });

  it('valida o tipo da resposta e exige ao menos uma resposta', async () => {
    const invalid = plainToInstance(CreateChecklistDto, {
      answers: [{ itemId: itemA, type: 'TALVEZ' }],
    });
    expect(await validate(invalid)).not.toHaveLength(0);

    const empty = plainToInstance(CreateChecklistDto, { answers: [] });
    expect(await validate(empty)).not.toHaveLength(0);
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
});
