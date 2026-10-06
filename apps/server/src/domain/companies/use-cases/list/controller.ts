import {
  Controller,
  ForbiddenException,
  Get,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from '../../../../common/auth/jwt-auth.guard';
import { CompanyListItem, ListCompaniesUseCase } from './use-case';

@Controller('companies')
export class ListCompaniesController {
  constructor(private readonly listCompanies: ListCompaniesUseCase) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  handle(
    @Req() request: AuthenticatedRequest,
    @Query('archived') archived?: string,
  ): Promise<CompanyListItem[]> {
    if (request.user.role !== UserRole.CONSULTANT) {
      throw new ForbiddenException(
        'Apenas consultores podem listar empresas',
      );
    }

    return this.listCompanies.execute(request.user.sub, archived === 'true');
  }
}
