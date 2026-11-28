import {
  Controller,
  Delete,
  ForbiddenException,
  HttpCode,
  HttpStatus,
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
import { DeleteMonthlyReportUseCase } from './use-case';

@Controller('companies/:companyId/monthly-reports')
export class DeleteMonthlyReportController {
  constructor(private readonly deleteReport: DeleteMonthlyReportUseCase) {}

  @Delete(':reportId')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Param('reportId', ParseUUIDPipe) reportId: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<void> {
    if (request.user.role !== UserRole.CONSULTANT) {
      throw new ForbiddenException(
        'Apenas consultores podem excluir relatórios mensais',
      );
    }

    return this.deleteReport.execute(companyId, reportId, request.user.sub);
  }
}