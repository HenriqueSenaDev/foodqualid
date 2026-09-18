import { Module } from '@nestjs/common';
import { AuthController } from './controller';
import { JwtAuthGuard } from './jwt-auth.guard';
import { JWTService } from './jwt.service';
import { AuthService } from './service';

@Module({
  controllers: [AuthController],
  providers: [AuthService, JWTService, JwtAuthGuard],
  exports: [JWTService, JwtAuthGuard],
})
export class AuthModule {}
