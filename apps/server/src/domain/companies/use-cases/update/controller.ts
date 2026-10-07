import {
  Body,
  Controller,
  ForbiddenException,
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
import { UpdateCompanyDto } from './dto';
import { UpdateCompanyResponse, UpdateCompanyUseCase } from './use-case';

@Controller('companies')
export class UpdateCompanyController {
  constructor(private readonly updateCompany: UpdateCompanyUseCase) {}

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  async handle(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCompanyDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<UpdateCompanyResponse> {
    if (request.user.role !== UserRole.CONSULTANT) {
      throw new ForbiddenException(
        'Apenas consultores podem editar empresas',
      );
    }

    return this.updateCompany.execute(id, dto, request.user.sub);
  }
}
