import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from '../../../../common/auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../../../../common/auth/roles.guard';
import { StockLabelPage, StockLabelPageQuery } from '../../pagination';
import { StockLabelResponse } from '../../presenter';
import { ListStockLabelHistoryUseCase } from './use-case';

@Controller('companies/:companyId/stock/labels')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.EMPLOYEE)
export class ListStockLabelHistoryController {
  constructor(private readonly useCase: ListStockLabelHistoryUseCase) {}

  @Get()
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Query() query: StockLabelPageQuery,
    @Req() request: AuthenticatedRequest,
  ): Promise<StockLabelPage<StockLabelResponse>> {
    return this.useCase.execute(companyId, query, request.user);
  }
}
