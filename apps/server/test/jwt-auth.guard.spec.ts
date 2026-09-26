import 'reflect-metadata';
import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../src/common/auth/jwt-auth.guard';
import { AUTH_ERROR_CODES, JWTService } from '../src/common/auth/jwt.service';
import { PrismaService } from '../src/common/database/prisma.service';

const payload = {
  sub: 'user-id',
  email: 'funcionario@foodqualid.com',
  role: UserRole.EMPLOYEE,
};

function setup(user: { deletedAt: Date | null } | null) {
  const config = { getOrThrow: () => 'secret' } as unknown as ConfigService;
  const jwtService = new JWTService(config);
  const prisma = { user: { findUnique: jest.fn().mockResolvedValue(user) } };
  const guard = new JwtAuthGuard(jwtService, prisma as unknown as PrismaService);
  const request: Record<string, unknown> = {
    headers: { authorization: `Bearer ${jwtService.signAccessToken(payload)}` },
  };
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return { guard, prisma, request, context };
}

async function rejectionCode(promise: Promise<unknown>) {
  const error = await promise.catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(UnauthorizedException);
  return ((error as UnauthorizedException).getResponse() as { code: string }).code;
}

describe('CT-US2.1.1-17 usuário removido perde o acesso', () => {
  it('libera a rota quando o usuário do token existe e está ativo', async () => {
    const { guard, prisma, request, context } = setup({ deletedAt: null });

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: payload.sub },
      select: { deletedAt: true },
    });
    expect(request.user).toMatchObject(payload);
  });

  it('nega com USER_INACTIVE quando o usuário foi excluído do banco', async () => {
    const { guard, context } = setup(null);

    expect(await rejectionCode(guard.canActivate(context))).toBe(
      AUTH_ERROR_CODES.USER_INACTIVE,
    );
  });

  it('nega com USER_INACTIVE quando o usuário foi desativado', async () => {
    const { guard, context } = setup({ deletedAt: new Date() });

    expect(await rejectionCode(guard.canActivate(context))).toBe(
      AUTH_ERROR_CODES.USER_INACTIVE,
    );
  });

  it('não consulta o banco quando o token não é informado', async () => {
    const { guard, prisma, request, context } = setup(null);
    request.headers = {};

    expect(await rejectionCode(guard.canActivate(context))).toBe(
      AUTH_ERROR_CODES.MISSING_ACCESS_TOKEN,
    );
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });
});
