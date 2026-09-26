import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthThrottlerGuard } from './auth-throttler.guard';
import { RecoverPasswordDto } from './recover-password.dto';
import { RefreshTokenDto } from './refresh-token.dto';
import { ResetPasswordDto } from './reset-password.dto';
import { AuthService, SignInResult } from './service';
import { SignInDto } from './sign-in.dto';
import { renderResetPasswordPage } from './views/reset-password.view';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('sign-in')
  @UseGuards(AuthThrottlerGuard)
  @HttpCode(HttpStatus.OK)
  signIn(@Body() dto: SignInDto): Promise<SignInResult> {
    return this.authService.signIn(dto);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  refresh(@Body() dto: RefreshTokenDto): Promise<SignInResult> {
    return this.authService.refreshToken(dto);
  }

  @Post('recover-password')
  @UseGuards(AuthThrottlerGuard)
  @HttpCode(HttpStatus.OK)
  recoverPassword(@Body() dto: RecoverPasswordDto): Promise<{ message: string }> {
    return this.authService.recoverPassword(dto);
  }

  @Get('reset-password')
  @Header('Content-Type', 'text/html; charset=utf-8')
  async renderResetPasswordForm(@Query('token') token?: string): Promise<string> {
    if (!token) {
      return renderResetPasswordPage({
        errorMessage:
          'Token de recuperação não informado. Solicite um novo link pelo aplicativo.',
      });
    }

    try {
      await this.authService.validateVerificationToken(token);
      return renderResetPasswordPage({ token });
    } catch {
      return renderResetPasswordPage({
        errorMessage:
          'Este link de recuperação é inválido ou expirou. Solicite um novo link pelo aplicativo.',
      });
    }
  }

  @Post('reset-password')
  @UseGuards(AuthThrottlerGuard)
  @HttpCode(HttpStatus.OK)
  resetPassword(@Body() dto: ResetPasswordDto): Promise<{ message: string }> {
    return this.authService.resetPassword(dto);
  }
}
