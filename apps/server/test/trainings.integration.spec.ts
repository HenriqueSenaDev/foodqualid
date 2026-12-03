import 'reflect-metadata';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaClient, TrainingStatus, UserRole } from '@prisma/client';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { AppModule } from '../src/app.module';
import { JWTService } from '../src/common/auth/jwt.service';
import { todayInSaoPaulo } from '../src/domain/trainings/schedule';
import { StorageService } from '../src/shared/storage/storage.service';

const url = process.env.TEST_DATABASE_URL;
const integration = url ? describe : describe.skip;

function shiftDate(days: number): string {
  const [year, month, day] = todayInSaoPaulo().split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days))
    .toISOString()
    .slice(0, 10);
}

integration('HTTP + PostgreSQL: treinamentos', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  let address: string;
  let companyId: string;
  let otherCompanyId: string;
  let employeeIds: string[];
  let otherEmployeeId: string;
  let deletedEmployeeId: string;
  let consultantToken: string;
  let ownerToken: string;
  let employeeToken: string;
  const runId = randomUUID();
  const uploaded = new Map<string, Buffer>();
  const storage = {
    uploadFile: jest.fn(
      async ({ key, body }: { key: string; body: Buffer }) => {
        uploaded.set(key, Buffer.from(body));
      },
    ),
    deleteFile: jest.fn(async (key: string) => {
      uploaded.delete(key);
    }),
    generatePresignedDownloadUrl: jest.fn(async ({ key }: { key: string }) => ({
      downloadUrl: `http://storage.test/${key}`,
      expiresAt: new Date(),
    })),
    generatePresignedUploadUrl: jest.fn(),
    fileExists: jest.fn(),
  };
  const pdf = () =>
    new Blob([Buffer.from('%PDF-1.7\n%integration')], {
      type: 'application/pdf',
    });

  async function request(
    path: string,
    token: string | undefined,
    method = 'GET',
    body?: Record<string, string | Blob>,
    json?: unknown,
  ) {
    let payload: FormData | string | undefined;
    if (body) {
      payload = new FormData();
      for (const [key, value] of Object.entries(body)) {
        if (value instanceof Blob) payload.append(key, value, `${key}.pdf`);
        else payload.append(key, value);
      }
    } else if (json !== undefined) {
      payload = JSON.stringify(json);
    }
    const response = await fetch(`${address}${path}`, {
      method,
      headers: {
        ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: payload,
    });
    return {
      status: response.status,
      body: response.status === 204 ? undefined : await response.json(),
    };
  }

  const trainingsPath = (company = companyId) =>
    `/companies/${company}/trainings`;

  beforeAll(async () => {
    const target = new URL(url!);
    if (
      !['localhost', '127.0.0.1'].includes(target.hostname) ||
      !target.pathname.endsWith('_test')
    ) {
      throw new Error(
        'TEST_DATABASE_URL deve apontar para um banco local com nome terminado em _test',
      );
    }
    process.env.DATABASE_URL = url;
    process.env.JWT_SECRET = 'local-integration-access-secret';
    process.env.JWT_REFRESH_SECRET = 'local-integration-refresh-secret';
    execFileSync(
      process.execPath,
      [
        require.resolve('prisma/build/index.js'),
        'migrate',
        'deploy',
        '--schema',
        resolve('prisma', 'schema.prisma'),
      ],
      { env: { ...process.env, DATABASE_URL: url }, stdio: 'pipe' },
    );
    prisma = new PrismaClient({ datasourceUrl: url });

    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(StorageService)
      .useValue(storage)
      .compile();
    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    await app.listen(0, '127.0.0.1');
    address = await app.getUrl();

    const user = (role: UserRole, prefix: string, extra: object = {}) =>
      prisma.user.create({
        data: {
          fullName: prefix,
          email: `${prefix}-${runId}@test.invalid`,
          password: 'not-used',
          role,
          ...extra,
        },
      });
    const consultant = await user(UserRole.CONSULTANT, 'consultant');
    const otherConsultant = await user(UserRole.CONSULTANT, 'other-consultant');
    const owner = await user(UserRole.OWNER, 'owner');
    const otherOwner = await user(UserRole.OWNER, 'other-owner');
    const company = await prisma.company.create({
      data: {
        name: 'Cozinha Central',
        cnpj: `${Date.now()}`.slice(-14).padStart(14, '1'),
        consultantId: otherConsultant.id,
        ownerId: owner.id,
      },
    });
    const otherCompany = await prisma.company.create({
      data: {
        name: 'Outra Cozinha',
        cnpj: `${Date.now() + 1}`.slice(-14).padStart(14, '2'),
        consultantId: otherConsultant.id,
        ownerId: otherOwner.id,
      },
    });
    companyId = company.id;
    otherCompanyId = otherCompany.id;
    const employees = [
      await user(UserRole.EMPLOYEE, 'ana', { companyId }),
      await user(UserRole.EMPLOYEE, 'bruno', { companyId }),
    ];
    employeeIds = employees.map((employee) => employee.id);
    deletedEmployeeId = (
      await user(UserRole.EMPLOYEE, 'carla', {
        companyId,
        deletedAt: new Date(),
      })
    ).id;
    otherEmployeeId = (
      await user(UserRole.EMPLOYEE, 'diego', { companyId: otherCompanyId })
    ).id;

    const jwt = app.get(JWTService);
    const token = (person: { id: string; email: string; role: UserRole }) =>
      jwt.signAccessToken({
        sub: person.id,
        email: person.email,
        role: person.role,
      });
    consultantToken = token(consultant);
    ownerToken = token(owner);
    employeeToken = token(employees[0]);
  });

  afterAll(async () => {
    await app?.close();
    await prisma?.$disconnect();
  });

  it('agenda, lista, finaliza, edita e exclui um treinamento', async () => {
    const created = await request(trainingsPath(), consultantToken, 'POST', {
      title: '  Boas   práticas ',
      scheduledDate: shiftDate(2),
      file: pdf(),
    });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      title: 'Boas práticas',
      scheduledDate: shiftDate(2),
      status: TrainingStatus.SCHEDULED,
      displayStatus: 'SCHEDULED',
      companyName: 'Cozinha Central',
      realizedDate: null,
    });
    expect(created.body.material.downloadUrl).toMatch(
      new RegExp(`^http://storage.test/trainings/${companyId}/.+\\.pdf$`),
    );
    expect(
      created.body.participants
        .map((item: { employeeId: string }) => item.employeeId)
        .sort(),
    ).toEqual([...employeeIds].sort());
    const trainingId = created.body.id;

    const list = await request(trainingsPath(), consultantToken);
    expect(list.status).toBe(200);
    expect(list.body.companyName).toBe('Cozinha Central');
    expect(list.body.trainings).toEqual([
      expect.objectContaining({
        id: trainingId,
        displayStatus: 'SCHEDULED',
        participantsCount: 2,
        hasMaterial: true,
      }),
    ]);

    const missing = await request(
      `${trainingsPath()}/${trainingId}`,
      consultantToken,
      'PATCH',
      {
        realized: 'true',
        participants: JSON.stringify([
          { employeeId: employeeIds[0], comment: 'Ótimo' },
        ]),
      },
    );
    expect(missing.status).toBe(400);
    expect(missing.body.message).toBe(
      'Informe um comentário para cada funcionário ativo da empresa',
    );

    const blank = await request(
      `${trainingsPath()}/${trainingId}`,
      consultantToken,
      'PATCH',
      {
        realized: 'true',
        participants: JSON.stringify(
          employeeIds.map((employeeId) => ({ employeeId, comment: '   ' })),
        ),
      },
    );
    expect(blank.status).toBe(400);
    expect(blank.body.message).toEqual([
      'participants.0.O comentário de cada participante é obrigatório',
      'participants.1.O comentário de cada participante é obrigatório',
    ]);

    const completed = await request(
      `${trainingsPath()}/${trainingId}`,
      consultantToken,
      'PATCH',
      {
        realized: 'true',
        removeMaterial: 'true',
        participants: JSON.stringify(
          employeeIds.map((employeeId, index) => ({
            employeeId,
            comment: ` Comentário   ${index} `,
          })),
        ),
      },
    );
    expect(completed.status).toBe(200);
    expect(completed.body).toMatchObject({
      status: TrainingStatus.COMPLETED,
      displayStatus: 'COMPLETED',
      realizedDate: todayInSaoPaulo(),
      material: null,
    });
    expect(
      completed.body.participants
        .map((item: { comment: string }) => item.comment)
        .sort(),
    ).toEqual(['Comentário 0', 'Comentário 1']);
    const stored = await prisma.training.findUniqueOrThrow({
      where: { id: trainingId },
      include: { participants: true },
    });
    expect(stored.storageFileId).toBeNull();
    expect(stored.participants).toHaveLength(2);
    expect(
      await prisma.storageFile.count({
        where: { externalId: { startsWith: `trainings/${companyId}/` } },
      }),
    ).toBe(1);

    const replaced = await request(
      `${trainingsPath()}/${trainingId}`,
      consultantToken,
      'PATCH',
      {
        title: 'Boas práticas revisado',
        realized: 'true',
        file: pdf(),
        participants: JSON.stringify(
          employeeIds.map((employeeId) => ({ employeeId, comment: 'Revisto' })),
        ),
      },
    );
    expect(replaced.status).toBe(200);
    expect(replaced.body.title).toBe('Boas práticas revisado');
    expect(replaced.body.material).not.toBeNull();

    const reopened = await request(
      `${trainingsPath()}/${trainingId}`,
      consultantToken,
      'PATCH',
      { realized: 'false' },
    );
    expect(reopened.status).toBe(200);
    expect(reopened.body).toMatchObject({
      status: TrainingStatus.SCHEDULED,
      realizedDate: null,
    });
    expect(
      reopened.body.participants.every(
        (item: { comment: null }) => item.comment === null,
      ),
    ).toBe(true);
    expect(
      await prisma.trainingParticipant.count({ where: { trainingId } }),
    ).toBe(0);

    const removed = await request(
      `${trainingsPath()}/${trainingId}`,
      consultantToken,
      'DELETE',
    );
    expect(removed.status).toBe(204);
    expect(
      (await prisma.training.findUniqueOrThrow({ where: { id: trainingId } }))
        .deletedAt,
    ).not.toBeNull();
    expect(
      (await request(trainingsPath(), consultantToken)).body.trainings,
    ).toEqual([]);
    expect(
      (await request(`${trainingsPath()}/${trainingId}`, consultantToken))
        .status,
    ).toBe(404);
    expect(
      (
        await request(
          `${trainingsPath()}/${trainingId}`,
          consultantToken,
          'DELETE',
        )
      ).status,
    ).toBe(404);
  });

  it('exibe como atrasado e permite finalizar o treinamento de data passada', async () => {
    const late = await prisma.training.create({
      data: {
        title: 'Higienização',
        scheduledDate: new Date(`${shiftDate(-1)}T00:00:00.000Z`),
        companyId,
      },
    });

    const list = await request(trainingsPath(), consultantToken);
    expect(
      list.body.trainings.find((item: { id: string }) => item.id === late.id),
    ).toMatchObject({ displayStatus: 'OVERDUE' });

    const done = await request(
      `${trainingsPath()}/${late.id}`,
      consultantToken,
      'PATCH',
      undefined,
      {
        realized: true,
        participants: employeeIds.map((employeeId) => ({
          employeeId,
          comment: 'Presente',
        })),
      },
    );
    expect(done.status).toBe(200);
    expect(done.body.displayStatus).toBe('COMPLETED');
  });

  it('valida título, data e arquivo ao agendar', async () => {
    const past = await request(trainingsPath(), consultantToken, 'POST', {
      title: 'Boas práticas',
      scheduledDate: shiftDate(-1),
    });
    expect(past.status).toBe(201);
    expect(past.body.scheduledDate).toBe(shiftDate(-1));
    const reloaded = await request(`${trainingsPath()}/${past.body.id}`, consultantToken);
    expect(reloaded.body.scheduledDate).toBe(shiftDate(-1));

    const invalid = await request(trainingsPath(), consultantToken, 'POST', {
      title: 'ab',
      scheduledDate: '2026-02-30',
    });
    expect(invalid.status).toBe(400);
    expect(invalid.body.message).toEqual(
      expect.arrayContaining([
        'O título do treinamento deve ter entre 3 e 100 caracteres',
        'Informe uma data válida no formato AAAA-MM-DD',
      ]),
    );

    const notPdf = await request(trainingsPath(), consultantToken, 'POST', {
      title: 'Boas práticas',
      scheduledDate: shiftDate(1),
      file: new Blob(['plain text'], { type: 'application/pdf' }),
    });
    expect(notPdf.status).toBe(400);
    expect(notPdf.body.message).toBe('O material deve ser um arquivo PDF');
  });

  it('permite qualquer consultora e bloqueia proprietário e funcionário', async () => {
    const created = await request(trainingsPath(), consultantToken, 'POST', {
      title: 'Sem vínculo',
      scheduledDate: shiftDate(1),
    });
    expect(created.status).toBe(201);

    for (const token of [ownerToken, employeeToken]) {
      expect((await request(trainingsPath(), token)).status).toBe(403);
      expect(
        (
          await request(trainingsPath(), token, 'POST', {
            title: 'Bloqueado',
            scheduledDate: shiftDate(1),
          })
        ).status,
      ).toBe(403);
    }
    expect((await request(trainingsPath(), undefined)).status).toBe(401);
  });

  it('não acessa treinamento por outra empresa', async () => {
    const created = await request(trainingsPath(), consultantToken, 'POST', {
      title: 'Isolado',
      scheduledDate: shiftDate(1),
    });
    const foreign = await request(
      `${trainingsPath(otherCompanyId)}/${created.body.id}`,
      consultantToken,
    );
    expect(foreign.status).toBe(404);

    const outsider = await request(
      `${trainingsPath()}/${created.body.id}`,
      consultantToken,
      'PATCH',
      {
        realized: 'true',
        participants: JSON.stringify([
          ...employeeIds.map((employeeId) => ({ employeeId, comment: 'ok' })),
          { employeeId: otherEmployeeId, comment: 'ok' },
        ]),
      },
    );
    expect(outsider.status).toBe(400);
  });

  describe('restrições do banco', () => {
    let trainingId: string;

    beforeEach(async () => {
      trainingId = (
        await prisma.training.create({
          data: {
            title: 'Restrições',
            scheduledDate: new Date(`${shiftDate(1)}T00:00:00.000Z`),
            companyId,
          },
        })
      ).id;
    });

    it('não repete o mesmo funcionário no treinamento', async () => {
      await prisma.trainingParticipant.create({
        data: { trainingId, employeeId: employeeIds[0], comment: 'ok' },
      });
      await expect(
        prisma.trainingParticipant.create({
          data: { trainingId, employeeId: employeeIds[0], comment: 'de novo' },
        }),
      ).rejects.toMatchObject({ code: 'P2002' });
    });

    it('aceita apenas funcionário da empresa do treinamento', async () => {
      await expect(
        prisma.trainingParticipant.create({
          data: { trainingId, employeeId: otherEmployeeId, comment: 'ok' },
        }),
      ).rejects.toThrow(/employee of the training company/);
      await expect(
        prisma.trainingParticipant.create({
          data: { trainingId, employeeId: employeeIds[0], comment: 'ok' },
        }),
      ).resolves.toBeDefined();
      await expect(
        prisma.trainingParticipant.create({
          data: { trainingId, employeeId: deletedEmployeeId, comment: 'ok' },
        }),
      ).resolves.toBeDefined();
    });

    it('limita o comentário a 255 caracteres', async () => {
      await expect(
        prisma.trainingParticipant.create({
          data: {
            trainingId,
            employeeId: employeeIds[1],
            comment: 'x'.repeat(256),
          },
        }),
      ).rejects.toBeDefined();
    });

    it('mantém o treinamento quando o arquivo deixa de existir', async () => {
      const file = await prisma.storageFile.create({
        data: {
          externalId: `trainings/${companyId}/${randomUUID()}.pdf`,
          mimetype: 'application/pdf',
          size: 10,
        },
      });
      await prisma.training.update({
        where: { id: trainingId },
        data: { storageFileId: file.id },
      });
      await prisma.storageFile.delete({ where: { id: file.id } });
      const training = await prisma.training.findUniqueOrThrow({
        where: { id: trainingId },
      });
      expect(training.storageFileId).toBeNull();
    });

    it('remove os participantes junto do treinamento', async () => {
      await prisma.trainingParticipant.create({
        data: { trainingId, employeeId: employeeIds[1], comment: 'ok' },
      });
      await prisma.training.delete({ where: { id: trainingId } });
      expect(
        await prisma.trainingParticipant.count({ where: { trainingId } }),
      ).toBe(0);
    });
  });
});
