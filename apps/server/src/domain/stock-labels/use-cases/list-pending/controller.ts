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
import { ListPendingStockLabelsUseCase } from './use-case';

@Controller('companies/:companyId/stock/pending-labels')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.EMPLOYEE)
export class ListPendingStockLabelsController {
  constructor(private readonly useCase: ListPendingStockLabelsUseCase) {}

  @Get()
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Query() query: StockLabelPageQuery,
    @Req() request: AuthenticatedRequest,
  ): Promise<StockLabelPage<StockLabelResponse>> {
    return this.useCase.execute(companyId, query, request.user);
  }
}
