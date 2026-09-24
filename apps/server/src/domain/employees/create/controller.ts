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
} from '../../../common/auth/jwt-auth.guard';
import { CreateEmployeeDto } from './dto';
import { CreateEmployeeResponse, CreateEmployeeUseCase } from './use-case';

@Controller('employees')
export class CreateEmployeeController {
  constructor(private readonly createEmployee: CreateEmployeeUseCase) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  handle(
    @Body() dto: CreateEmployeeDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<CreateEmployeeResponse> {
    if (request.user.role !== UserRole.OWNER) {
      throw new ForbiddenException(
        'Apenas proprietários podem cadastrar funcionários',
      );
    }

    return this.createEmployee.execute(dto, request.user.sub);
  }
}
