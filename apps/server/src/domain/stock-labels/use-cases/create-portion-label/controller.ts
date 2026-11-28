import {
  Body,
  Controller,
  Post,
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
import { Roles, RolesGuard } from '../../../../common/auth/roles.guard';
import { CreateStockLabelDto } from '../../dto';
import { StockLabelResponse } from '../../presenter';
import { CreateStockPortionLabelUseCase } from './use-case';

@Controller('companies/:companyId/stock/portions/:portionId/label')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.EMPLOYEE)
export class CreateStockPortionLabelController {
  constructor(private readonly useCase: CreateStockPortionLabelUseCase) {}

  @Post()
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Param('portionId', ParseUUIDPipe) portionId: string,
    @Body() dto: CreateStockLabelDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<StockLabelResponse> {
    return this.useCase.execute(companyId, portionId, dto, request.user);
  }
}
