import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { MailerModule } from '../../shared/mailer/module';
import {
  AUTH_THROTTLE_LIMIT,
  AUTH_THROTTLE_TTL_MS,
  AuthThrottlerGuard,
} from './auth-throttler.guard';
import { AuthController } from './controller';
import { JwtAuthGuard } from './jwt-auth.guard';
import { JWTService } from './jwt.service';
import { AuthService } from './service';

@Module({
  imports: [
    MailerModule,
    ThrottlerModule.forRoot([{ ttl: AUTH_THROTTLE_TTL_MS, limit: AUTH_THROTTLE_LIMIT }]),
  ],
  controllers: [AuthController],
  providers: [AuthService, JWTService, JwtAuthGuard, AuthThrottlerGuard],
  exports: [JWTService, JwtAuthGuard],
})
export class AuthModule {}
