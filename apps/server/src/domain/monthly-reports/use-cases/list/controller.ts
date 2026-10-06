import {
  Controller,
  ForbiddenException,
  Get,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from '../../../../common/auth/jwt-auth.guard';
import {
  ListMonthlyReportsResponse,
  ListMonthlyReportsUseCase,
} from './use-case';

@Controller('companies/:companyId/monthly-reports')
export class ListMonthlyReportsController {
  constructor(private readonly listReports: ListMonthlyReportsUseCase) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  handle(
    @Param('companyId') companyId: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<ListMonthlyReportsResponse> {
    if (request.user.role !== UserRole.CONSULTANT) {
      throw new ForbiddenException(
        'Apenas consultores podem visualizar os relatórios da empresa',
      );
    }

    return this.listReports.execute(companyId, request.user.sub);
  }
}
