import {
  Controller,
  ForbiddenException,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from '../../../../common/auth/jwt-auth.guard';
import { ArchiveCompanyUseCase } from './use-case';

@Controller('companies')
export class ArchiveCompanyController {
  constructor(private readonly archiveCompany: ArchiveCompanyUseCase) {}

  @Patch(':id/archive')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  async handle(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<void> {
    if (request.user.role !== UserRole.CONSULTANT) {
      throw new ForbiddenException(
        'Apenas consultores podem arquivar empresas',
      );
    }

    await this.archiveCompany.execute(id, request.user.sub);
  }
}
