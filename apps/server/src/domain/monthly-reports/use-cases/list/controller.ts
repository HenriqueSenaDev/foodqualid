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
import {
  ListMonthlyReportsResponse,
  ListMonthlyReportsUseCase,
} from './use-case';

@Controller('companies/:companyId/monthly-reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.CONSULTANT, UserRole.OWNER)
export class ListMonthlyReportsController {
  constructor(private readonly listReports: ListMonthlyReportsUseCase) {}

  @Get()
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<ListMonthlyReportsResponse> {
    return this.listReports.execute(companyId, request.user);
  }
}