import {
  Controller,
  Get,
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
import { StockPortionResponse } from '../../presenter';
import { ListStockPortionsUseCase } from './use-case';

@Controller('companies/:companyId/stock/portions')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.EMPLOYEE)
export class ListStockPortionsController {
  constructor(private readonly listStockPortions: ListStockPortionsUseCase) {}

  @Get()
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<StockPortionResponse[]> {
    return this.listStockPortions.execute(companyId, request.user);
  }
}
