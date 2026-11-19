import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { PrismaService } from '../database/prisma.service';
import { AUTH_ERROR_CODES, JWTService, TokenPayload } from './jwt.service';
import { USER_ACCESS_SELECT, isUserInactive } from './user-access';

export type AuthenticatedRequest = Request & { user: TokenPayload };

const BEARER_SCHEME = 'Bearer';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JWTService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractBearerToken(request);

    if (!token) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: 'Token de acesso não informado',
        code: AUTH_ERROR_CODES.MISSING_ACCESS_TOKEN,
      });
    }

    const payload = this.jwtService.verifyAccessToken(token);

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: USER_ACCESS_SELECT,
    });

    if (isUserInactive(user)) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: 'Usuário não encontrado ou inativo',
        code: AUTH_ERROR_CODES.USER_INACTIVE,
      });
    }

    request.user = {
      ...payload,
      email: typeof user?.email === 'string' ? user.email : payload.email,
      role: user?.role ?? payload.role,
    };

    return true;
  }

  private extractBearerToken(request: Request): string | undefined {
    const [scheme, token] = request.headers.authorization?.split(' ') ?? [];

    return scheme === BEARER_SCHEME && token ? token : undefined;
  }
}
