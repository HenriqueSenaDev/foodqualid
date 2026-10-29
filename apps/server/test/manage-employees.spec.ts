import 'reflect-metadata';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma, UserRole } from '@prisma/client';
import { ManageEmployeesUseCase } from '../src/domain/employees/manage/use-case';
import { PrismaService } from '../src/common/database/prisma.service';
import { JwtAuthGuard } from '../src/common/auth/jwt-auth.guard';
import { JWTService, TokenPayload } from '../src/common/auth/jwt.service';
import { USER_ACCESS_SELECT, UserAccessState } from '../src/common/auth/user-access';

const owner: TokenPayload = {
  sub: 'owner',
  email: 'owner@test.invalid',
  role: UserRole.OWNER,
};
const consultant = { ...owner, sub: 'consultant', role: UserRole.CONSULTANT };
const employee = { ...owner, sub: 'employee', role: UserRole.EMPLOYEE };
const dto = {
  name: 'Ana Silva',
  email: 'ana@test.invalid',
  jobTitle: 'Cozinheira',
};
function setup() {
  const prisma = {
    company: {
      findFirst: jest
        .fn()
        .mockResolvedValue({ id: 'company', name: 'Empresa' }),
    },
    user: {
      findMany: jest
        .fn()
        .mockResolvedValue([
          {
            id: 'employee',
            fullName: dto.name,
            email: dto.email,
            jobTitle: null,
          },
        ]),
      findUnique: jest.fn().mockResolvedValue({ id: 'employee' }),
      update: jest
        .fn()
        .mockResolvedValue({ id: 'employee', fullName: dto.name, ...dto }),
    },
  };
  return {
    prisma,
    service: new ManageEmployeesUseCase(prisma as unknown as PrismaService),
  };
}
const prismaError = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('test', {
    code,
    clientVersion: '6',
  });

describe('Gerência de funcionários', () => {
  it('lista apenas funcionários ativos da empresa autorizada, preservando cargo legado nulo', async () => {
    const { prisma, service } = setup();
    const result = await service.list(owner);
    expect(prisma.company.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          ownerId: owner.sub,
          deletedAt: null,
          owner: { deletedAt: null },
        },
      }),
    );
    expect(prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          companyId: 'company',
          deletedAt: null,
          role: UserRole.EMPLOYEE,
        },
      }),
    );
    expect(result.employees[0]).toEqual(
      expect.objectContaining({ name: dto.name, jobTitle: null }),
    );
    expect(result.canManage).toBe(true);
  });
  it('exige empresa da consultora e retorna somente leitura', async () => {
    const { prisma, service } = setup();
    await expect(service.list(consultant)).rejects.toThrow(BadRequestException);
    expect((await service.list(consultant, 'company')).canManage).toBe(false);
    expect(prisma.company.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: 'company',
          consultantId: consultant.sub,
          consultant: { deletedAt: null },
          deletedAt: null,
        },
      }),
    );
  });
  it('nega listagem de empresa alheia e acesso de funcionário', async () => {
    const { prisma, service } = setup();
    prisma.company.findFirst.mockResolvedValueOnce(null);
    await expect(service.list(owner, 'other')).rejects.toThrow(
      ForbiddenException,
    );
    await expect(service.list(employee)).rejects.toThrow(ForbiddenException);
    expect(prisma.user.findMany).not.toHaveBeenCalled();
  });
  it.each([consultant, employee])('nega mutações para $role', async (actor) => {
    const { prisma, service } = setup();
    await expect(service.update(actor, 'employee', dto)).rejects.toThrow(
      ForbiddenException,
    );
    await expect(service.remove(actor, 'employee')).rejects.toThrow(
      ForbiddenException,
    );
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
  it('nega edição de ID alheio, removido ou que não é funcionário', async () => {
    const { prisma, service } = setup();
    prisma.user.findUnique.mockResolvedValueOnce(null);
    await expect(service.update(owner, 'other', dto)).rejects.toThrow(
      NotFoundException,
    );
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
  it('mantém o filtro de autorização na escrita e não altera perfil, empresa ou senha', async () => {
    const { prisma, service } = setup();
    await service.update(owner, 'employee', dto);
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: 'employee',
          role: UserRole.EMPLOYEE,
          deletedAt: null,
          employer: {
            ownerId: owner.sub,
            deletedAt: null,
            owner: { deletedAt: null },
          },
        },
        data: { fullName: dto.name, email: dto.email, jobTitle: dto.jobTitle },
      }),
    );
  });
  it('traduz conflito de e-mail e remoção concorrente', async () => {
    const { prisma, service } = setup();
    prisma.user.update.mockRejectedValueOnce(prismaError('P2002'));
    await expect(service.update(owner, 'employee', dto)).rejects.toThrow(
      ConflictException,
    );
    prisma.user.update.mockRejectedValueOnce(prismaError('P2025'));
    await expect(service.update(owner, 'employee', dto)).rejects.toThrow(
      NotFoundException,
    );
  });
  it('soft delete preserva dados e filtra empresa e perfil na operação', async () => {
    const { prisma, service } = setup();
    await service.remove(owner, 'employee');
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: {
        id: 'employee',
        role: UserRole.EMPLOYEE,
        deletedAt: null,
        employer: {
          ownerId: owner.sub,
          deletedAt: null,
          owner: { deletedAt: null },
        },
      },
      data: { deletedAt: expect.any(Date) },
      select: { id: true },
    });
    prisma.user.update.mockRejectedValueOnce(prismaError('P2025'));
    await expect(service.remove(owner, 'other')).rejects.toThrow(
      NotFoundException,
    );
  });
});

describe('Sessões depois da exclusão', () => {
  const activeUser: UserAccessState = {
    deletedAt: null,
    employer: null,
    ownedCompanies: [],
  };
  function guardSetup(user: UserAccessState | null) {
    const jwt = { verifyAccessToken: jest.fn().mockReturnValue(employee) };
    const prisma = { user: { findUnique: jest.fn().mockResolvedValue(user) } };
    const request = {
      headers: { authorization: 'Bearer old-token' },
      user: undefined,
    };
    const context = { switchToHttp: () => ({ getRequest: () => request }) };
    const guard = new JwtAuthGuard(
      jwt as unknown as JWTService,
      prisma as unknown as PrismaService,
    );
    return { guard, prisma, request, context };
  }
  it.each([null, { ...activeUser, deletedAt: new Date() }])(
    'rejeita token ainda válido de usuário removido/inexistente',
    async (user) => {
      const { guard, context } = guardSetup(user);
      await expect(guard.canActivate(context as never)).rejects.toThrow(
        UnauthorizedException,
      );
    },
  );
  it('usa perfil e e-mail do token após verificar o estado atual no banco', async () => {
    const { guard, prisma, request, context } = guardSetup(activeUser);
    await expect(guard.canActivate(context as never)).resolves.toBe(true);
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: employee.sub },
      select: USER_ACCESS_SELECT,
    });
    expect(request.user).toEqual(employee);
  });
});
