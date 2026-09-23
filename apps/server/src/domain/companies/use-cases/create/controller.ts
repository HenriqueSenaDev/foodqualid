import {
  Body,
  Controller,
  ForbiddenException,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from '../../../../common/auth/jwt-auth.guard';
import { CreateCompanyDto } from './dto';
import { CreateCompanyResponse, CreateCompanyUseCase } from './use-case';

@Controller('companies')
export class CreateCompanyController {
  constructor(private readonly createCompany: CreateCompanyUseCase) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  handle(
    @Body() dto: CreateCompanyDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<CreateCompanyResponse> {
    if (request.user.role !== UserRole.CONSULTANT) {
      throw new ForbiddenException(
        'Apenas consultores podem cadastrar empresas',
      );
    }

    return this.createCompany.execute(dto, request.user.sub);
  }
}
