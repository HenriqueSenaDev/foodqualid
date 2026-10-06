import {
  Body,
  Controller,
  ForbiddenException,
  Param,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UserRole } from '@prisma/client';
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from '../../../../common/auth/jwt-auth.guard';
import { CreateMonthlyReportDto } from './dto';
import {
  CreateMonthlyReportResponse,
  CreateMonthlyReportUseCase,
} from './use-case';

@Controller('companies/:companyId/monthly-reports')
export class CreateMonthlyReportController {
  constructor(private readonly createReport: CreateMonthlyReportUseCase) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 100 * 1024 * 1024, // 100MB
      },
    }),
  )
  handle(
    @Param('companyId') companyId: string,
    @Body() dto: CreateMonthlyReportDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Req() request: AuthenticatedRequest,
  ): Promise<CreateMonthlyReportResponse> {
    if (request.user.role !== UserRole.CONSULTANT) {
      throw new ForbiddenException(
        'Apenas consultores podem enviar relatórios mensais',
      );
    }

    return this.createReport.execute(companyId, request.user.sub, dto, file);
  }
}
