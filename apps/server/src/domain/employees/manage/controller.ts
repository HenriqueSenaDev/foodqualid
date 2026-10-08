import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { IsOptional, IsUUID } from 'class-validator';
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from '../../../common/auth/jwt-auth.guard';
import { EmployeeDetailsDto } from '../create/dto';
import { ManageEmployeesUseCase } from './use-case';

export class ListEmployeesQuery {
  @IsOptional()
  @IsUUID()
  companyId?: string;
}

@Controller('employees')
@UseGuards(JwtAuthGuard)
export class ManageEmployeesController {
  constructor(private readonly employees: ManageEmployeesUseCase) {}

  @Get()
  list(
    @Req() request: AuthenticatedRequest,
    @Query() query: ListEmployeesQuery,
  ) {
    return this.employees.list(request.user, query.companyId);
  }

  @Put(':id')
  update(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: EmployeeDetailsDto,
  ) {
    return this.employees.update(request.user, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.employees.remove(request.user, id);
  }
}
