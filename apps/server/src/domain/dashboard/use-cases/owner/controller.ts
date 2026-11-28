import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Req,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from '../../../../common/auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../../../../common/auth/roles.guard';
import { GetOwnerDashboardUseCase, OwnerDashboardResponse } from './use-case';

@Controller('companies/:companyId/dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.OWNER)
export class GetOwnerDashboardController {
  constructor(private readonly getDashboard: GetOwnerDashboardUseCase) {}

  @Get()
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<OwnerDashboardResponse> {
    return this.getDashboard.execute(companyId, request.user.sub);
  }
}
