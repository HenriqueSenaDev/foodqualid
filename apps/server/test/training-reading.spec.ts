import "reflect-metadata";
import {
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { TrainingStatus, UserRole } from "@prisma/client";
import { PrismaService } from "../src/common/database/prisma.service";
import { StorageService } from "../src/shared/storage/storage.service";
import { TokenPayload } from "../src/common/auth/jwt.service";
import { RolesGuard } from "../src/common/auth/roles.guard";
import { ListTrainingsUseCase } from "../src/domain/trainings/use-cases/list/use-case";
import { GetTrainingUseCase } from "../src/domain/trainings/use-cases/get/use-case";
import { ListTrainingsController } from "../src/domain/trainings/use-cases/list/controller";
import { GetTrainingController } from "../src/domain/trainings/use-cases/get/controller";
import { CreateTrainingController } from "../src/domain/trainings/use-cases/create/controller";
import { UpdateTrainingController } from "../src/domain/trainings/use-cases/update/controller";
import { DeleteTrainingController } from "../src/domain/trainings/use-cases/delete/controller";
import { TrainingCompaniesController } from "../src/domain/trainings/use-cases/companies/controller";

const companyId = "5f0f3b1e-0000-4000-8000-000000000001";
const trainingId = "5f0f3b1e-0000-4000-8000-0000000000f1";
const employeeId = "5f0f3b1e-0000-4000-8000-0000000000e1";
const otherEmployeeId = "5f0f3b1e-0000-4000-8000-0000000000e2";

const ownerUser: TokenPayload = {
  sub: "5f0f3b1e-0000-4000-8000-000000000002",
  email: "proprietario.b@foodqualid.com",
  role: UserRole.OWNER,
};

const employeeUser: TokenPayload = {
  sub: employeeId,
  email: "lucas.henrique.batista@example.com",
  role: UserRole.EMPLOYEE,
};

const consultantUser: TokenPayload = {
  sub: "5f0f3b1e-0000-4000-8000-000000000003",
  email: "consultora@foodqualid.com",
  role: UserRole.CONSULTANT,
};

function setup() {
  const prisma = {
    company: {
      findFirst: jest.fn().mockImplementation(({ where }) => {
        if (where.id === companyId) {
          if (where.ownerId && where.ownerId !== ownerUser.sub)
            return Promise.resolve(null);
          return Promise.resolve({ id: companyId, name: "Cantina Maré Alta" });
        }
        return Promise.resolve(null);
      }),
      findMany: jest
        .fn()
        .mockResolvedValue([{ id: companyId, name: "Cantina Maré Alta" }]),
    },
    user: {
      findFirst: jest.fn().mockImplementation(({ where }) => {
        if (
          where.id === employeeId &&
          (!where.companyId || where.companyId === companyId)
        ) {
          return Promise.resolve({
            id: employeeId,
            fullName: "Lucas Henrique Batista",
            jobTitle: "Estoquista",
            employer: { id: companyId, name: "Cantina Maré Alta" },
          });
        }
        return Promise.resolve(null);
      }),
      findMany: jest.fn().mockResolvedValue([
        {
          id: employeeId,
          fullName: "Lucas Henrique Batista",
          jobTitle: "Estoquista",
        },
        {
          id: otherEmployeeId,
          fullName: "Beatriz Sousa Azevedo",
          jobTitle: "Atendente",
        },
      ]),
      count: jest.fn().mockResolvedValue(2),
    },
    training: {
      findFirst: jest.fn(),
      findMany: jest.fn().mockResolvedValue([]),
    },
  };

  const storage = {
    generatePresignedDownloadUrl: jest.fn().mockResolvedValue({
      downloadUrl: "https://storage.example.com/material.pdf",
    }),
  };

  const listUseCase = new ListTrainingsUseCase(
    prisma as unknown as PrismaService,
  );
  const getUseCase = new GetTrainingUseCase(
    prisma as unknown as PrismaService,
    storage as unknown as StorageService,
  );
  const companiesController = new TrainingCompaniesController(
    prisma as unknown as PrismaService,
  );

  return { prisma, storage, listUseCase, getUseCase, companiesController };
}

describe("visualização de treinamentos — autorização e isolamento", () => {
  describe("Proprietário (OWNER)", () => {
    it("lista treinamentos da própria empresa", async () => {
      const { prisma, listUseCase } = setup();
      prisma.training.findMany.mockResolvedValue([
        {
          id: trainingId,
          title: "Higienização e Boas Práticas",
          scheduledDate: new Date("2026-10-15T00:00:00.000Z"),
          realizedDate: new Date("2026-10-15T00:00:00.000Z"),
          status: TrainingStatus.COMPLETED,
          storageFileId: null,
          _count: { select: { participants: true } },
        },
      ]);

      const result = await listUseCase.execute(companyId, ownerUser);

      expect(result.companyName).toBe("Cantina Maré Alta");
      expect(result.canManage).toBe(false);
      expect(result.userRole).toBe(UserRole.OWNER);
      expect(result.trainings).toHaveLength(1);
      expect(result.trainings[0].title).toBe("Higienização e Boas Práticas");
      expect(result.trainings[0].displayStatus).toBe("COMPLETED");
    });

    it("bloqueia consulta a treinamentos de outra empresa", async () => {
      const { listUseCase } = setup();

      await expect(
        listUseCase.execute("00000000-0000-0000-0000-000000000000", ownerUser),
      ).rejects.toThrow(NotFoundException);
    });

    it("exibe todos os feedbacks dos participantes em treinamento realizado", async () => {
      const { prisma, getUseCase } = setup();
      prisma.training.findFirst.mockResolvedValue({
        id: trainingId,
        title: "Boas Práticas de Manipulação",
        scheduledDate: new Date("2026-10-15T00:00:00.000Z"),
        realizedDate: new Date("2026-10-15T00:00:00.000Z"),
        status: TrainingStatus.COMPLETED,
        companyId,
        company: { name: "Cantina Maré Alta" },
        storageFile: null,
        participants: [
          {
            employeeId,
            comment: "Excelente conteúdo sobre estoque",
            employee: {
              id: employeeId,
              fullName: "Lucas Henrique Batista",
              jobTitle: "Estoquista",
            },
          },
          {
            employeeId: otherEmployeeId,
            comment: "Muito esclarecedor",
            employee: {
              id: otherEmployeeId,
              fullName: "Beatriz Sousa Azevedo",
              jobTitle: "Atendente",
            },
          },
        ],
      });

      const result = await getUseCase.execute(companyId, trainingId, ownerUser);

      expect(result.canManage).toBe(false);
      expect(result.userRole).toBe(UserRole.OWNER);
      expect(result.participants).toHaveLength(2);
      expect(result.participants[0].name).toBe("Lucas Henrique Batista");
      expect(result.participants[0].comment).toBe(
        "Excelente conteúdo sobre estoque",
      );
      expect(result.participants[1].name).toBe("Beatriz Sousa Azevedo");
      expect(result.participants[1].comment).toBe("Muito esclarecedor");
    });

    it("não exibe feedbacks quando o treinamento ainda está agendado", async () => {
      const { prisma, getUseCase } = setup();
      prisma.training.findFirst.mockResolvedValue({
        id: trainingId,
        title: "Treinamento Futuro",
        scheduledDate: new Date("2026-12-01T00:00:00.000Z"),
        realizedDate: null,
        status: TrainingStatus.SCHEDULED,
        companyId,
        company: { name: "Cantina Maré Alta" },
        storageFile: null,
        participants: [],
      });

      const result = await getUseCase.execute(companyId, trainingId, ownerUser);

      expect(result.displayStatus).toBe("SCHEDULED");
      expect(result.participants).toEqual([]);
    });
  });

  describe("Funcionário (EMPLOYEE)", () => {
    it("lista apenas treinamentos relacionados e oculta contadores de outros participantes", async () => {
      const { prisma, listUseCase } = setup();
      prisma.training.findMany.mockResolvedValue([
        {
          id: trainingId,
          title: "Higienização de Alimentos",
          scheduledDate: new Date("2026-10-15T00:00:00.000Z"),
          realizedDate: new Date("2026-10-15T00:00:00.000Z"),
          status: TrainingStatus.COMPLETED,
          storageFileId: null,
          _count: { select: { participants: true } },
        },
      ]);

      const result = await listUseCase.execute(companyId, employeeUser);

      expect(result.companyName).toBe("Cantina Maré Alta");
      expect(result.canManage).toBe(false);
      expect(result.userRole).toBe(UserRole.EMPLOYEE);
      expect(result.trainings).toHaveLength(1);
      // Garante que não expõe a contagem total de participantes da empresa
      expect(result.trainings[0].participantsCount).toBe(1);
      expect(prisma.training.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            companyId,
            OR: [
              { status: TrainingStatus.SCHEDULED },
              { participants: { some: { employeeId: employeeUser.sub } } },
            ],
          }),
        }),
      );
    });

    it("bloqueia funcionário tentando acessar outra empresa", async () => {
      const { listUseCase } = setup();

      await expect(
        listUseCase.execute(
          "00000000-0000-0000-0000-000000000000",
          employeeUser,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it("detalha treinamento trazendo somente o próprio feedback", async () => {
      const { prisma, getUseCase } = setup();
      prisma.training.findFirst.mockResolvedValue({
        id: trainingId,
        title: "Boas Práticas de Manipulação",
        scheduledDate: new Date("2026-10-15T00:00:00.000Z"),
        realizedDate: new Date("2026-10-15T00:00:00.000Z"),
        status: TrainingStatus.COMPLETED,
        companyId,
        company: { name: "Cantina Maré Alta" },
        storageFile: null,
        participants: [
          {
            employeeId,
            comment: "Meu feedback pessoal",
            employee: {
              id: employeeId,
              fullName: "Lucas Henrique Batista",
              jobTitle: "Estoquista",
            },
          },
        ],
      });

      const result = await getUseCase.execute(
        companyId,
        trainingId,
        employeeUser,
      );

      // Garante que a query Prisma filtrou no banco pelo employeeId
      expect(prisma.training.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          include: expect.objectContaining({
            participants: expect.objectContaining({
              where: { employeeId: employeeUser.sub },
            }),
          }),
        }),
      );

      expect(result.canManage).toBe(false);
      expect(result.userRole).toBe(UserRole.EMPLOYEE);
      expect(result.participants).toHaveLength(1);
      expect(result.participants[0].employeeId).toBe(employeeId);
      expect(result.participants[0].name).toBe("Lucas Henrique Batista");
      expect(result.participants[0].comment).toBe("Meu feedback pessoal");
    });

    it("bloqueia acesso a treinamento em que o funcionário não participou", async () => {
      const { prisma, getUseCase } = setup();
      prisma.training.findFirst.mockResolvedValue(null);

      await expect(
        getUseCase.execute(companyId, "treinamento-alheio", employeeUser),
      ).rejects.toThrow(NotFoundException);
    });

    it("não exibe feedbacks em treinamento agendado para funcionário", async () => {
      const { prisma, getUseCase } = setup();
      prisma.training.findFirst.mockResolvedValue({
        id: trainingId,
        title: "Treinamento Futuro",
        scheduledDate: new Date("2026-12-01T00:00:00.000Z"),
        realizedDate: null,
        status: TrainingStatus.SCHEDULED,
        companyId,
        company: { name: "Cantina Maré Alta" },
        storageFile: null,
        participants: [],
      });

      const result = await getUseCase.execute(
        companyId,
        trainingId,
        employeeUser,
      );

      expect(result.participants).toEqual([]);
    });

    it("assina e inclui URL do material quando presente", async () => {
      const { prisma, getUseCase } = setup();
      prisma.training.findFirst.mockResolvedValue({
        id: trainingId,
        title: "Treinamento com PDF",
        scheduledDate: new Date("2026-12-01T00:00:00.000Z"),
        realizedDate: null,
        status: TrainingStatus.SCHEDULED,
        companyId,
        company: { name: "Cantina Maré Alta" },
        storageFile: {
          id: "file-1",
          externalId: "trainings/company/file-1.pdf",
          size: 1024,
          mimetype: "application/pdf",
          deletedAt: null,
        },
        participants: [],
      });

      const result = await getUseCase.execute(
        companyId,
        trainingId,
        employeeUser,
      );

      expect(result.material).toEqual({
        id: "file-1",
        size: 1024,
        mimetype: "application/pdf",
        downloadUrl: "https://storage.example.com/material.pdf",
      });
    });
  });

  describe("Consulta de empresas (/trainings/companies)", () => {
    it("retorna empresas do proprietário", async () => {
      const { companiesController } = setup();
      const req = { user: ownerUser } as any;

      const result = await companiesController.list(req);

      expect(result).toEqual([{ id: companyId, name: "Cantina Maré Alta" }]);
    });

    it("retorna empresa empregadora do funcionário", async () => {
      const { companiesController } = setup();
      const req = { user: employeeUser } as any;

      const result = await companiesController.list(req);

      expect(result).toEqual([{ id: companyId, name: "Cantina Maré Alta" }]);
    });
  });

  describe("Guards e bloqueio de escrita no backend", () => {
    const reflector = new Reflector();
    const guard = new RolesGuard(reflector);

    const contextFor = (target: any, role: UserRole) =>
      ({
        getHandler: () => target.prototype.handle,
        getClass: () => target,
        switchToHttp: () => ({
          getRequest: () => ({ user: { sub: "user-id", role } }),
        }),
      }) as unknown as ExecutionContext;

    it("permite CONSULTANT, OWNER e EMPLOYEE nas rotas de leitura (List e Get)", () => {
      for (const role of [
        UserRole.CONSULTANT,
        UserRole.OWNER,
        UserRole.EMPLOYEE,
      ]) {
        expect(
          guard.canActivate(contextFor(ListTrainingsController, role)),
        ).toBe(true);
        expect(guard.canActivate(contextFor(GetTrainingController, role))).toBe(
          true,
        );
      }
    });

    it("bloqueia OWNER e EMPLOYEE nas rotas de escrita (Create, Update, Delete)", () => {
      for (const role of [UserRole.OWNER, UserRole.EMPLOYEE]) {
        expect(() =>
          guard.canActivate(contextFor(CreateTrainingController, role)),
        ).toThrow(ForbiddenException);
        expect(() =>
          guard.canActivate(contextFor(UpdateTrainingController, role)),
        ).toThrow(ForbiddenException);
        expect(() =>
          guard.canActivate(contextFor(DeleteTrainingController, role)),
        ).toThrow(ForbiddenException);
      }
    });
  });
});
