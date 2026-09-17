import {
  Body,
  Controller,
  ForbiddenException,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import type { Request } from 'express';
import { JwtAuthGuard } from '../../../../auth/jwt-auth.guard';
import { CreateCompanyDto } from './dto';
import { CreateCompanyResponse, CreateCompanyUseCase } from './use-case';

interface AuthenticatedUser {
  userId: string;
  email: string;
  role: string;
}

@Controller('companies')
export class CreateCompanyController {
  constructor(private readonly createCompany: CreateCompanyUseCase) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  handle(
    @Body() dto: CreateCompanyDto,
    @Req() request: Request,
  ): Promise<CreateCompanyResponse> {
    const user = request.user as AuthenticatedUser;

    if (user.role !== Role.CONSULTOR) {
      throw new ForbiddenException(
        'Apenas consultores podem cadastrar empresas',
      );
    }

    return this.createCompany.execute(dto, user.userId);
  }
}
