import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { AUTH_ERROR_CODES, JWTService, TokenPayload } from './jwt.service';

export type AuthenticatedRequest = Request & { user: TokenPayload };

const BEARER_SCHEME = 'Bearer';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JWTService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractBearerToken(request);

    if (!token) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: 'Token de acesso não informado',
        code: AUTH_ERROR_CODES.MISSING_ACCESS_TOKEN,
      });
    }

    request.user = this.jwtService.verifyAccessToken(token);

    return true;
  }

  private extractBearerToken(request: Request): string | undefined {
    const [scheme, token] = request.headers.authorization?.split(' ') ?? [];

    return scheme === BEARER_SCHEME && token ? token : undefined;
  }
}
