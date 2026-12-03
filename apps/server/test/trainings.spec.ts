import 'reflect-metadata';
import {
  BadRequestException,
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { TrainingStatus, UserRole } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { Roles, RolesGuard } from '../src/common/auth/roles.guard';
import { PrismaService } from '../src/common/database/prisma.service';
import { StorageService } from '../src/shared/storage/storage.service';
import { TokenPayload } from '../src/common/auth/jwt.service';
import { ensurePdfMaterial } from '../src/domain/trainings/material';
import {
  getDisplayStatus,
  isValidDateOnly,
  todayInSaoPaulo,
} from '../src/domain/trainings/schedule';
import { CreateTrainingDto } from '../src/domain/trainings/use-cases/create/dto';
import { CreateTrainingUseCase } from '../src/domain/trainings/use-cases/create/use-case';
import { DeleteTrainingUseCase } from '../src/domain/trainings/use-cases/delete/use-case';
import { GetTrainingUseCase } from '../src/domain/trainings/use-cases/get/use-case';
import { ListTrainingsUseCase } from '../src/domain/trainings/use-cases/list/use-case';
import { UpdateTrainingDto } from '../src/domain/trainings/use-cases/update/dto';
import { UpdateTrainingUseCase } from '../src/domain/trainings/use-cases/update/use-case';

const companyId = '5f0f3b1e-0000-4000-8000-000000000001';
const trainingId = '5f0f3b1e-0000-4000-8000-0000000000f1';
const employeeA = '5f0f3b1e-0000-4000-8000-0000000000a1';
const employeeB = '5f0f3b1e-0000-4000-8000-0000000000b2';

const consultantActor: TokenPayload = {
  sub: '5f0f3b1e-0000-4000-8000-000000000003',
  email: 'consultant@foodqualid.com',
  role: UserRole.CONSULTANT,
};

const pdfBuffer = Buffer.from('%PDF-1.7\n%test');

const pdf = (overrides: Partial<Express.Multer.File> = {}) =>
  ({
    mimetype: 'application/pdf',
    originalname: 'material.pdf',
    size: pdfBuffer.length,
    buffer: pdfBuffer,
    ...overrides,
  }) as Express.Multer.File;

function shiftDate(days: number): string {
  const [year, month, day] = todayInSaoPaulo().split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days))
    .toISOString()
    .slice(0, 10);
}

function setup(
  options: {
    company?: object | null;
    training?: object | null;
    employees?: { id: string }[];
  } = {},
) {
  const prisma = {
    company: {
      findFirst: jest
        .fn()
        .mockResolvedValue(
          'company' in options
            ? options.company
            : { id: companyId, name: 'Cozinha Central' },
        ),
    },
    training: {
      create: jest.fn().mockResolvedValue({ id: trainingId }),
      findFirst: jest.fn().mockResolvedValue(
        'training' in options
          ? options.training
          : {
              scheduledDate: new Date(`${shiftDate(-3)}T00:00:00.000Z`),
              realizedDate: null,
            },
      ),
      findMany: jest.fn().mockResolvedValue([]),
      update: jest.fn().mockResolvedValue({ id: trainingId }),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    trainingParticipant: {
      deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
      createMany: jest.fn().mockResolvedValue({ count: 0 }),
    },
    user: {
      findMany: jest
        .fn()
        .mockResolvedValue(
          options.employees ?? [{ id: employeeA }, { id: employeeB }],
        ),
      count: jest.fn().mockResolvedValue(2),
    },
    $transaction: jest.fn(),
  };
  prisma.$transaction.mockImplementation(async (callback: any) =>
    callback(prisma),
  );
  const storage = {
    uploadFile: jest.fn().mockResolvedValue(undefined),
    deleteFile: jest.fn().mockResolvedValue(undefined),
    generatePresignedDownloadUrl: jest.fn().mockResolvedValue({
      downloadUrl: 'http://storage.local/material.pdf',
      expiresAt: new Date(),
    }),
  };
  const details = { execute: jest.fn().mockResolvedValue({ id: trainingId }) };
  return {
    prisma,
    storage,
    details,
    db: prisma as unknown as PrismaService,
    files: storage as unknown as StorageService,
    getTraining: details as unknown as GetTrainingUseCase,
  };
}

async function errorsOf<T extends object>(
  cls: new () => T,
  body: object,
): Promise<string[]> {
  const errors = await validate(plainToInstance(cls, body), {
    whitelist: true,
  });
  const flatten = (list: typeof errors): string[] =>
    list.flatMap((error) => [
      ...Object.values(error.constraints ?? {}),
      ...flatten(error.children ?? []),
    ]);
  return flatten(errors);
}

describe('agenda de treinamentos', () => {
  it('aceita apenas datas ISO sem horário que existem no calendário', () => {
    expect(isValidDateOnly('2026-09-10')).toBe(true);
    expect(isValidDateOnly('2026-02-30')).toBe(false);
    expect(isValidDateOnly('2026-09-10T10:00:00Z')).toBe(false);
    expect(isValidDateOnly('10/09/2026')).toBe(false);
  });

  it('usa o dia de São Paulo, não o dia UTC, como data de hoje', () => {
    expect(todayInSaoPaulo(new Date('2026-09-11T02:30:00.000Z'))).toBe(
      '2026-09-10',
    );
    expect(todayInSaoPaulo(new Date('2026-09-11T03:00:00.000Z'))).toBe(
      '2026-09-11',
    );
  });

  it('marca como atrasado apenas a partir do dia seguinte à data agendada', () => {
    expect(
      getDisplayStatus(TrainingStatus.SCHEDULED, '2026-09-10', '2026-09-10'),
    ).toBe('SCHEDULED');
    expect(
      getDisplayStatus(TrainingStatus.SCHEDULED, '2026-09-10', '2026-09-11'),
    ).toBe('OVERDUE');
    expect(
      getDisplayStatus(TrainingStatus.COMPLETED, '2026-09-10', '2026-09-11'),
    ).toBe('COMPLETED');
  });
});

describe('material do treinamento', () => {
  it('aceita um PDF válido', () => {
    expect(() => ensurePdfMaterial(pdf())).not.toThrow();
  });

  it.each([
    ['tipo diferente de PDF', { mimetype: 'image/png' }],
    ['extensão diferente de .pdf', { originalname: 'material.png' }],
    ['assinatura diferente de PDF', { buffer: Buffer.from('not a pdf') }],
  ])('recusa arquivo com %s', (_, overrides) => {
    expect(() => ensurePdfMaterial(pdf(overrides))).toThrow(
      'O material deve ser um arquivo PDF',
    );
  });

  it('recusa arquivo acima de 100 MB', () => {
    expect(() =>
      ensurePdfMaterial(pdf({ size: 100 * 1024 * 1024 + 1 })),
    ).toThrow('O material não pode exceder 100 MB');
  });
});

describe('validação dos dados do treinamento', () => {
  it('normaliza os espaços do título antes de validar', async () => {
    const dto = plainToInstance(CreateTrainingDto, {
      title: '  Boas   práticas  ',
      scheduledDate: '2026-09-10',
    });
    expect(dto.title).toBe('Boas práticas');
    expect(await validate(dto)).toHaveLength(0);
  });

  it('exige título entre 3 e 100 caracteres', async () => {
    expect(
      await errorsOf(CreateTrainingDto, {
        title: '  ab ',
        scheduledDate: '2026-09-10',
      }),
    ).toContain('O título do treinamento deve ter entre 3 e 100 caracteres');
    expect(
      await errorsOf(CreateTrainingDto, {
        title: 'a'.repeat(101),
        scheduledDate: '2026-09-10',
      }),
    ).toContain('O título do treinamento deve ter entre 3 e 100 caracteres');
  });

  it('recusa data com horário ou inexistente', async () => {
    expect(
      await errorsOf(CreateTrainingDto, {
        title: 'Boas práticas',
        scheduledDate: '2026-02-30',
      }),
    ).toContain('Informe uma data válida no formato AAAA-MM-DD');
  });

  it('lê o estado de realização e os comentários enviados como multipart', async () => {
    const dto = plainToInstance(UpdateTrainingDto, {
      realized: 'true',
      participants: JSON.stringify([
        { employeeId: employeeA, comment: '  Atento   às normas ' },
      ]),
    });
    expect(dto.realized).toBe(true);
    expect(dto.participants?.[0].comment).toBe('Atento às normas');
    expect(await validate(dto)).toHaveLength(0);
  });

  it('exige comentário não vazio de até 255 caracteres quando realizado', async () => {
    const errors = await errorsOf(UpdateTrainingDto, {
      realized: true,
      participants: [
        { employeeId: employeeA, comment: '   ' },
        { employeeId: employeeB, comment: 'x'.repeat(256) },
      ],
    });
    expect(errors).toContain('O comentário de cada participante é obrigatório');
    expect(errors).toContain('O comentário não pode exceder 255 caracteres');
  });

  it('exige a lista de comentários apenas quando realizado', async () => {
    expect(await errorsOf(UpdateTrainingDto, { realized: true })).toContain(
      'Informe o comentário de cada participante',
    );
    expect(await errorsOf(UpdateTrainingDto, { realized: 'false' })).toEqual(
      [],
    );
  });

  it('recusa funcionário com identificador inválido', async () => {
    expect(
      await errorsOf(UpdateTrainingDto, {
        realized: true,
        participants: [{ employeeId: 'abc', comment: 'ok' }],
      }),
    ).toContain('Funcionário inválido');
  });
});

describe('agendar treinamento', () => {
  it('cria o agendamento sem material', async () => {
    const { prisma, storage, db, files, getTraining } = setup();
    const date = shiftDate(0);

    await new CreateTrainingUseCase(db, files, getTraining).execute(companyId, {
      title: 'Boas práticas',
      scheduledDate: date,
    });

    expect(storage.uploadFile).not.toHaveBeenCalled();
    expect(prisma.training.create).toHaveBeenCalledWith({
      data: {
        title: 'Boas práticas',
        scheduledDate: new Date(`${date}T00:00:00.000Z`),
        company: { connect: { id: companyId } },
      },
      select: { id: true },
    });
  });

  it('envia o PDF ao storage e registra o arquivo junto do treinamento', async () => {
    const { prisma, storage, db, files, getTraining } = setup();

    await new CreateTrainingUseCase(db, files, getTraining).execute(
      companyId,
      { title: 'Boas práticas', scheduledDate: shiftDate(5) },
      pdf(),
    );

    const [{ key }] = storage.uploadFile.mock.calls[0];
    expect(key).toMatch(new RegExp(`^trainings/${companyId}/.+\\.pdf$`));
    expect(prisma.training.create.mock.calls[0][0].data.storageFile).toEqual({
      create: {
        externalId: key,
        mimetype: 'application/pdf',
        size: pdfBuffer.length,
      },
    });
  });

  it('persiste a data passada ao agendar', async () => {
    const { prisma, db, files, getTraining } = setup();
    const scheduledDate = shiftDate(-1);
    await new CreateTrainingUseCase(db, files, getTraining).execute(companyId, {
      title: 'Boas práticas', scheduledDate,
    });
    expect(prisma.training.create.mock.calls[0][0].data.scheduledDate)
      .toEqual(new Date(`${scheduledDate}T00:00:00.000Z`));
  });

  it('responde 404 para empresa inexistente', async () => {
    const { db, files, getTraining } = setup({ company: null });

    await expect(
      new CreateTrainingUseCase(db, files, getTraining).execute(companyId, {
        title: 'Boas práticas',
        scheduledDate: shiftDate(1),
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('não exige vínculo da consultora com a empresa', async () => {
    const { prisma, db, files, getTraining } = setup();

    await new CreateTrainingUseCase(db, files, getTraining).execute(companyId, {
      title: 'Boas práticas',
      scheduledDate: shiftDate(1),
    });

    expect(prisma.company.findFirst).toHaveBeenCalledWith({
      where: { id: companyId, deletedAt: null },
      select: { id: true },
    });
  });

  it('apaga o arquivo enviado se o registro falhar', async () => {
    const { prisma, storage, db, files, getTraining } = setup();
    prisma.training.create.mockRejectedValue(new Error('db down'));

    await expect(
      new CreateTrainingUseCase(db, files, getTraining).execute(
        companyId,
        { title: 'Boas práticas', scheduledDate: shiftDate(1) },
        pdf(),
      ),
    ).rejects.toThrow('db down');
    expect(storage.deleteFile).toHaveBeenCalledWith(
      storage.uploadFile.mock.calls[0][0].key,
    );
  });
});

describe('listar treinamentos', () => {
  it('calcula o estado de apresentação e a quantidade de participantes', async () => {
    const { prisma, db } = setup();
    prisma.training.findMany.mockResolvedValue([
      {
        id: 'late',
        title: 'Atrasado',
        scheduledDate: new Date(`${shiftDate(-1)}T00:00:00.000Z`),
        realizedDate: null,
        status: TrainingStatus.SCHEDULED,
        storageFileId: null,
        _count: { participants: 0 },
      },
      {
        id: 'today',
        title: 'Hoje',
        scheduledDate: new Date(`${shiftDate(0)}T00:00:00.000Z`),
        realizedDate: null,
        status: TrainingStatus.SCHEDULED,
        storageFileId: 'file',
        _count: { participants: 0 },
      },
      {
        id: 'done',
        title: 'Finalizado',
        scheduledDate: new Date(`${shiftDate(-9)}T00:00:00.000Z`),
        realizedDate: new Date(`${shiftDate(-9)}T00:00:00.000Z`),
        status: TrainingStatus.COMPLETED,
        storageFileId: null,
        _count: { participants: 5 },
      },
    ]);

    const result = await new ListTrainingsUseCase(db).execute(
      companyId,
      consultantActor,
    );

    expect(result.companyName).toBe('Cozinha Central');
    expect(
      result.trainings.map(
        ({ id, displayStatus, participantsCount, hasMaterial }) => ({
          id,
          displayStatus,
          participantsCount,
          hasMaterial,
        }),
      ),
    ).toEqual([
      {
        id: 'late',
        displayStatus: 'OVERDUE',
        participantsCount: 2,
        hasMaterial: false,
      },
      {
        id: 'today',
        displayStatus: 'SCHEDULED',
        participantsCount: 2,
        hasMaterial: true,
      },
      {
        id: 'done',
        displayStatus: 'COMPLETED',
        participantsCount: 5,
        hasMaterial: false,
      },
    ]);
    expect(prisma.training.findMany.mock.calls[0][0].where).toEqual({
      companyId,
      deletedAt: null,
    });
  });
});

describe('detalhar treinamento', () => {
  const stored = {
    id: trainingId,
    title: 'Boas práticas',
    scheduledDate: new Date('2026-09-10T00:00:00.000Z'),
    realizedDate: new Date('2026-09-10T00:00:00.000Z'),
    status: TrainingStatus.COMPLETED,
    companyId,
    company: { name: 'Cozinha Central' },
    storageFile: {
      id: 'file',
      externalId: 'trainings/x.pdf',
      size: 10,
      mimetype: 'application/pdf',
      deletedAt: null,
    },
    participants: [{ employeeId: employeeA, comment: 'Participou bem' }],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  it('retorna todos os funcionários ativos com o comentário registrado', async () => {
    const { prisma, db, files } = setup();
    prisma.training.findFirst.mockResolvedValue(stored);
    prisma.user.findMany.mockResolvedValue([
      { id: employeeA, fullName: 'Ana', jobTitle: 'Cozinheira' },
      { id: employeeB, fullName: 'Bruno', jobTitle: null },
    ]);

    const result = await new GetTrainingUseCase(db, files).execute(
      companyId,
      trainingId,
      consultantActor,
    );

    expect(result.scheduledDate).toBe('2026-09-10');
    expect(result.displayStatus).toBe('COMPLETED');
    expect(result.material?.downloadUrl).toBe(
      'http://storage.local/material.pdf',
    );
    expect(result.participants).toEqual([
      {
        employeeId: employeeA,
        name: 'Ana',
        jobTitle: 'Cozinheira',
        comment: 'Participou bem',
      },
      { employeeId: employeeB, name: 'Bruno', jobTitle: null, comment: null },
    ]);
  });

  it('não devolve comentários quando o treinamento não foi realizado', async () => {
    const { prisma, db, files } = setup();
    prisma.training.findFirst.mockResolvedValue({
      ...stored,
      status: TrainingStatus.SCHEDULED,
      storageFile: null,
    });
    prisma.user.findMany.mockResolvedValue([
      { id: employeeA, fullName: 'Ana', jobTitle: null },
    ]);

    const result = await new GetTrainingUseCase(db, files).execute(
      companyId,
      trainingId,
      consultantActor,
    );

    expect(result.material).toBeNull();
    expect(result.participants[0].comment).toBeNull();
  });

  it('responde 404 para treinamento excluído ou de outra empresa', async () => {
    const { prisma, db, files } = setup();
    prisma.training.findFirst.mockResolvedValue(null);

    await expect(
      new GetTrainingUseCase(db, files).execute(
        companyId,
        trainingId,
        consultantActor,
      ),
    ).rejects.toThrow(NotFoundException);
    expect(prisma.training.findFirst.mock.calls[0][0].where).toMatchObject({
      id: trainingId,
      companyId,
      deletedAt: null,
    });
  });
});

describe('editar treinamento', () => {
  const feedback = [
    { employeeId: employeeA, comment: 'Ótimo' },
    { employeeId: employeeB, comment: 'Precisa revisar' },
  ];

  it('finaliza o treinamento atrasado com o comentário de todos os funcionários', async () => {
    const { prisma, db, files, getTraining } = setup();

    await new UpdateTrainingUseCase(db, files, getTraining).execute(
      companyId,
      trainingId,
      { realized: true, participants: feedback },
    );

    const { data } = prisma.training.update.mock.calls[0][0];
    expect(data.status).toBe(TrainingStatus.COMPLETED);
    expect(data.realizedDate).toEqual(
      new Date(`${todayInSaoPaulo()}T00:00:00.000Z`),
    );
    expect(prisma.trainingParticipant.deleteMany).toHaveBeenCalledWith({
      where: { trainingId, employeeId: { in: [employeeA, employeeB] } },
    });
    expect(prisma.trainingParticipant.createMany).toHaveBeenCalledWith({
      data: feedback.map((item) => ({ trainingId, ...item })),
    });
  });

  it.each([
    ['comentário faltando', [feedback[0]]],
    ['funcionário repetido', [feedback[0], feedback[0], feedback[1]]],
    [
      'funcionário de fora da empresa',
      [
        ...feedback,
        {
          employeeId: '5f0f3b1e-0000-4000-8000-0000000000c3',
          comment: 'x',
        },
      ],
    ],
  ])('recusa a finalização com %s', async (_, participants) => {
    const { prisma, db, files, getTraining } = setup();

    await expect(
      new UpdateTrainingUseCase(db, files, getTraining).execute(
        companyId,
        trainingId,
        { realized: true, participants },
      ),
    ).rejects.toThrow(
      'Informe um comentário para cada funcionário ativo da empresa',
    );
    expect(prisma.training.update).not.toHaveBeenCalled();
  });

  it('recusa a finalização quando a empresa não tem funcionários', async () => {
    const { db, files, getTraining } = setup({ employees: [] });

    await expect(
      new UpdateTrainingUseCase(db, files, getTraining).execute(
        companyId,
        trainingId,
        { realized: true, participants: feedback },
      ),
    ).rejects.toThrow('A empresa não possui funcionários para avaliar');
  });

  it('volta para agendado e descarta os comentários ao marcar não realizado', async () => {
    const { prisma, db, files, getTraining } = setup();

    await new UpdateTrainingUseCase(db, files, getTraining).execute(
      companyId,
      trainingId,
      { realized: false, title: 'Novo título' },
    );

    const { data } = prisma.training.update.mock.calls[0][0];
    expect(data).toMatchObject({
      title: 'Novo título',
      status: TrainingStatus.SCHEDULED,
      realizedDate: null,
    });
    expect(prisma.trainingParticipant.deleteMany).toHaveBeenCalledWith({
      where: { trainingId },
    });
    expect(prisma.user.findMany).not.toHaveBeenCalled();
  });

  it('persiste a data passada ao reagendar', async () => {
    const { prisma, db, files, getTraining } = setup();
    const scheduledDate = shiftDate(-1);
    await new UpdateTrainingUseCase(db, files, getTraining).execute(
      companyId, trainingId, { realized: false, scheduledDate },
    );
    expect(prisma.training.update.mock.calls[0][0].data.scheduledDate)
      .toEqual(new Date(`${scheduledDate}T00:00:00.000Z`));
  });

  it('mantém a data passada de um treinamento atrasado ao editar outros dados', async () => {
    const { prisma, db, files, getTraining } = setup();

    await new UpdateTrainingUseCase(db, files, getTraining).execute(
      companyId,
      trainingId,
      { realized: false, scheduledDate: shiftDate(-3), title: 'Ajuste' },
    );

    expect(prisma.training.update).toHaveBeenCalled();
  });

  it('substitui o material enviando um novo PDF', async () => {
    const { prisma, storage, db, files, getTraining } = setup();

    await new UpdateTrainingUseCase(db, files, getTraining).execute(
      companyId,
      trainingId,
      { realized: false },
      pdf(),
    );

    expect(storage.uploadFile).toHaveBeenCalled();
    expect(
      prisma.training.update.mock.calls[0][0].data.storageFile.create,
    ).toMatchObject({ mimetype: 'application/pdf' });
  });

  it('remove o material apenas desvinculando o arquivo', async () => {
    const { prisma, storage, db, files, getTraining } = setup();

    await new UpdateTrainingUseCase(db, files, getTraining).execute(
      companyId,
      trainingId,
      { realized: false, removeMaterial: true },
    );

    expect(prisma.training.update.mock.calls[0][0].data.storageFile).toEqual({
      disconnect: true,
    });
    expect(storage.deleteFile).not.toHaveBeenCalled();
  });

  it('recusa enviar e remover o material na mesma edição', async () => {
    const { db, files, getTraining } = setup();

    await expect(
      new UpdateTrainingUseCase(db, files, getTraining).execute(
        companyId,
        trainingId,
        { realized: false, removeMaterial: true },
        pdf(),
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('responde 404 para treinamento inexistente', async () => {
    const { db, files, getTraining } = setup({ training: null });

    await expect(
      new UpdateTrainingUseCase(db, files, getTraining).execute(
        companyId,
        trainingId,
        { realized: false },
      ),
    ).rejects.toThrow(NotFoundException);
  });
});

describe('excluir treinamento', () => {
  it('exclui logicamente o treinamento', async () => {
    const { prisma, db } = setup();

    await new DeleteTrainingUseCase(db).execute(companyId, trainingId);

    expect(prisma.training.updateMany).toHaveBeenCalledWith({
      where: {
        id: trainingId,
        companyId,
        deletedAt: null,
        company: { deletedAt: null },
      },
      data: { deletedAt: expect.any(Date) },
    });
  });

  it('responde 404 quando não há treinamento ativo', async () => {
    const { prisma, db } = setup();
    prisma.training.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      new DeleteTrainingUseCase(db).execute(companyId, trainingId),
    ).rejects.toThrow(NotFoundException);
  });
});

describe('autorização por papel', () => {
  class Target {
    @Roles(UserRole.CONSULTANT)
    handle() {}
  }

  const context = (role: UserRole) =>
    ({
      getHandler: () => Target.prototype.handle,
      getClass: () => Target,
      switchToHttp: () => ({
        getRequest: () => ({ user: { sub: 'user', role } }),
      }),
    }) as unknown as ExecutionContext;

  const guard = new RolesGuard(new Reflector());

  it('permite a consultora', () => {
    expect(guard.canActivate(context(UserRole.CONSULTANT))).toBe(true);
  });

  it.each([UserRole.OWNER, UserRole.EMPLOYEE])('bloqueia %s', (role) => {
    expect(() => guard.canActivate(context(role))).toThrow(ForbiddenException);
  });
});
