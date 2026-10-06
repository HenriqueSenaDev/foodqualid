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
import { UnarchiveCompanyUseCase } from './use-case';

@Controller('companies')
export class UnarchiveCompanyController {
  constructor(private readonly unarchiveCompany: UnarchiveCompanyUseCase) {}

  @Patch(':id/unarchive')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  async handle(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<void> {
    if (request.user.role !== UserRole.CONSULTANT) {
      throw new ForbiddenException(
        'Apenas consultores podem reativar empresas',
      );
    }

    await this.unarchiveCompany.execute(id, request.user.sub);
  }
}
