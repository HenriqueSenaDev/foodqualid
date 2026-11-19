import {
  BadRequestException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { MailerService } from '../../shared/mailer/service';
import { passwordRecoveryTemplate } from '../../shared/mailer/templates/password-recovery';
import { PrismaService } from '../database/prisma.service';
import { AUTH_ERROR_CODES, JWTService, TokenPayload } from './jwt.service';
import { RecoverPasswordDto } from './recover-password.dto';
import { RefreshTokenDto } from './refresh-token.dto';
import { ResetPasswordDto } from './reset-password.dto';
import { SignInDto } from './sign-in.dto';
import { USER_ACCESS_INCLUDE, isUserInactive } from './user-access';

export type AuthenticatedUser = {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  companyId: string | null;
  companyName: string | null;
};

export type SignInResult = {
  accessToken: string;
  refreshToken: string;
  user: AuthenticatedUser;
};

const INVALID_CREDENTIALS_MESSAGE = 'E-mail ou senha inválidos';
const TOKEN_EXPIRATION_MINUTES = 30;
const BCRYPT_ROUNDS = 10;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JWTService,
    private readonly mailer: MailerService,
    private readonly config: ConfigService,
  ) {}

  async signIn({ email, password }: SignInDto): Promise<SignInResult> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: USER_ACCESS_INCLUDE,
    });

    if (!user || isUserInactive(user)) {
      throw new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE);
    }

    const passwordMatches = await bcrypt.compare(password, user.password);

    if (!passwordMatches) {
      throw new UnauthorizedException(INVALID_CREDENTIALS_MESSAGE);
    }

    const payload: TokenPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    return {
      accessToken: this.jwtService.signAccessToken(payload),
      refreshToken: this.jwtService.signRefreshToken(payload),
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        companyId:
          user.role === UserRole.EMPLOYEE
            ? user.employer?.id ?? null
            : user.role === UserRole.OWNER
              ? (user.ownedCompanies ?? []).find((c) => !c.archivedAt)?.id ?? user.ownedCompanies?.[0]?.id ?? null
              : null,
        companyName:
          user.role === UserRole.EMPLOYEE
            ? user.employer?.name ?? null
            : user.role === UserRole.OWNER
              ? (user.ownedCompanies ?? []).find((c) => !c.archivedAt)?.name ?? user.ownedCompanies?.[0]?.name ?? null
              : null,
      },
    };
  }

  async refreshToken({ refreshToken }: RefreshTokenDto): Promise<SignInResult> {
    const payload = this.jwtService.verifyRefreshToken(refreshToken);

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: USER_ACCESS_INCLUDE,
    });

    if (!user || isUserInactive(user)) {
      throw new UnauthorizedException({
        statusCode: 401,
        message: 'Usuário não encontrado ou inativo',
        code: AUTH_ERROR_CODES.USER_INACTIVE,
      });
    }

    const tokenPayload: TokenPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    return {
      accessToken: this.jwtService.signAccessToken(tokenPayload),
      refreshToken,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        companyId:
          user.role === UserRole.EMPLOYEE
            ? user.employer?.id ?? null
            : user.role === UserRole.OWNER
              ? (user.ownedCompanies ?? []).find((c) => !c.archivedAt)?.id ?? user.ownedCompanies?.[0]?.id ?? null
              : null,
        companyName:
          user.role === UserRole.EMPLOYEE
            ? user.employer?.name ?? null
            : user.role === UserRole.OWNER
              ? (user.ownedCompanies ?? []).find((c) => !c.archivedAt)?.name ?? user.ownedCompanies?.[0]?.name ?? null
              : null,
      },
    };
  }

  async recoverPassword({ email }: RecoverPasswordDto): Promise<{ message: string }> {
    const genericMessage =
      'Se o e-mail estiver cadastrado, você receberá instruções para redefinir sua senha.';

    const user = await this.prisma.user.findUnique({
      where: { email },
      include: USER_ACCESS_INCLUDE,
    });

    if (!user || isUserInactive(user)) {
      return { message: genericMessage };
    }

    const token = await this.createVerificationToken(user.id);

    const appBaseUrl = (
      this.config.get<string>('APP_URL') ?? 'http://localhost:3000'
    ).replace(/\/+$/, '');
    const resetPasswordUrl = `${appBaseUrl}/auth/reset-password?token=${token}`;

    try {
      const { subject, html } = passwordRecoveryTemplate({
        userName: user.fullName,
        userEmail: user.email,
        resetPasswordUrl,
      });

      await this.mailer.sendMail({
        to: user.email,
        subject,
        html,
      });
    } catch (error) {
      this.logger.error(
        `Failed to send password recovery email to ${user.email}`,
        error instanceof Error ? error.stack : undefined,
      );
    }

    return { message: genericMessage };
  }

  async resetPassword({ token, password }: ResetPasswordDto): Promise<{ message: string }> {
    const record = await this.validateVerificationToken(token);

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: record.userId },
        data: { password: passwordHash },
      });

      await tx.verificationToken.deleteMany({
        where: { userId: record.userId },
      });
    });

    return { message: 'Senha alterada com sucesso.' };
  }

  async createVerificationToken(userId: string): Promise<string> {
    await this.prisma.verificationToken.deleteMany({
      where: { userId },
    });

    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + TOKEN_EXPIRATION_MINUTES * 60 * 1000);

    await this.prisma.verificationToken.create({
      data: {
        token,
        userId,
        expiresAt,
      },
    });

    return token;
  }

  async validateVerificationToken(token: string) {
    const record = await this.prisma.verificationToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!record || record.expiresAt < new Date()) {
      if (record) {
        await this.prisma.verificationToken.delete({ where: { id: record.id } }).catch(() => undefined);
      }
      throw new BadRequestException('Token de recuperação inválido ou expirado');
    }

    if (record.user.deletedAt) {
      throw new BadRequestException('Usuário inativo ou não encontrado');
    }

    return record;
  }

  async invalidateVerificationTokens(userId: string): Promise<void> {
    await this.prisma.verificationToken.deleteMany({
      where: { userId },
    });
  }
}
