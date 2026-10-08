import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserRole } from '@prisma/client';
import * as jwt from 'jsonwebtoken';

export type TokenPayload = {
  sub: string;
  email: string;
  role: UserRole;
};

export const AUTH_ERROR_CODES = {
  INVALID_ACCESS_TOKEN: 'INVALID_ACCESS_TOKEN',
  MISSING_ACCESS_TOKEN: 'MISSING_ACCESS_TOKEN',
  INVALID_REFRESH_TOKEN: 'INVALID_REFRESH_TOKEN',
  USER_INACTIVE: 'USER_INACTIVE',
} as const;

export type AuthErrorCode = (typeof AUTH_ERROR_CODES)[keyof typeof AUTH_ERROR_CODES];

const ACCESS_TOKEN_TTL_SECONDS = 60 * 60 * 24;
const REFRESH_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7;

@Injectable()
export class JWTService {
  constructor(private readonly config: ConfigService) {}

  signAccessToken(payload: TokenPayload): string {
    return jwt.sign(payload, this.accessSecret, {
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    });
  }

  signRefreshToken(payload: TokenPayload): string {
    return jwt.sign(payload, this.refreshSecret, {
      expiresIn: REFRESH_TOKEN_TTL_SECONDS,
    });
  }

  verifyAccessToken(token: string): TokenPayload {
    try {
      return jwt.verify(token, this.accessSecret) as TokenPayload;
    } catch {
      throw new UnauthorizedException({
        statusCode: 401,
        message: 'Token de acesso inválido ou expirado',
        code: AUTH_ERROR_CODES.INVALID_ACCESS_TOKEN,
      });
    }
  }

  verifyRefreshToken(token: string): TokenPayload {
    try {
      return jwt.verify(token, this.refreshSecret) as TokenPayload;
    } catch {
      throw new UnauthorizedException({
        statusCode: 401,
        message: 'Refresh token inválido ou expirado',
        code: AUTH_ERROR_CODES.INVALID_REFRESH_TOKEN,
      });
    }
  }

  private get accessSecret(): string {
    return this.config.getOrThrow<string>('JWT_SECRET');
  }

  private get refreshSecret(): string {
    return this.config.getOrThrow<string>('JWT_REFRESH_SECRET');
  }
}
