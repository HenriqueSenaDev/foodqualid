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
import { GetMonthlyReportUseCase, MonthlyReportDetails } from './use-case';

@Controller('companies/:companyId/monthly-reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.CONSULTANT, UserRole.OWNER)
export class GetMonthlyReportController {
  constructor(private readonly getReport: GetMonthlyReportUseCase) {}

  @Get(':reportId')
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Param('reportId', ParseUUIDPipe) reportId: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<MonthlyReportDetails> {
    return this.getReport.execute(companyId, reportId, request.user);
  }
}