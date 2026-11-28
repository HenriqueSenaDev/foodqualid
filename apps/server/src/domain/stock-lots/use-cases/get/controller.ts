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
import { StockLotResponse } from '../../presenter';
import { GetStockLotUseCase } from './use-case';

@Controller('companies/:companyId/stock/lots/:lotId')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.EMPLOYEE)
export class GetStockLotController {
  constructor(private readonly getStockLot: GetStockLotUseCase) {}

  @Get()
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Param('lotId', ParseUUIDPipe) lotId: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<StockLotResponse> {
    return this.getStockLot.execute(companyId, lotId, request.user);
  }
}
