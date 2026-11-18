import { Controller, Get, Param, ParseEnumPipe, ParseUUIDPipe, Query, Req, UseGuards } from '@nestjs/common';
import { ProductGroup, UserRole } from '@prisma/client';
import { AuthenticatedRequest, JwtAuthGuard } from '../../../../common/auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../../../../common/auth/roles.guard';
import { StockLotResponse } from '../../presenter';
import { ListStockLotsUseCase } from './use-case';

enum ExpirationOrder { ASC = 'asc', DESC = 'desc' }

@Controller('companies/:companyId/stock/lots')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.EMPLOYEE)
export class ListStockLotsController {
  constructor(private readonly listStockLots: ListStockLotsUseCase) {}

  @Get()
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Req() request: AuthenticatedRequest,
    @Query('group', new ParseEnumPipe(ProductGroup, { optional: true })) group?: ProductGroup,
    @Query('expirationOrder', new ParseEnumPipe(ExpirationOrder, { optional: true })) expirationOrder?: ExpirationOrder,
  ): Promise<StockLotResponse[]> {
    return this.listStockLots.execute(companyId, request.user, { group, expirationOrder });
  }
}
