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

import { StockLabelResponse } from '../../presenter';
import { GetStockLotExitLabelUseCase } from './use-case';

@Controller('companies/:companyId/stock/lot-exits/:lotExitId/label')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.EMPLOYEE)
export class GetStockLotExitLabelController {
  constructor(private readonly useCase: GetStockLotExitLabelUseCase) {}

  @Get()
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Param('lotExitId', ParseUUIDPipe) lotExitId: string,

    @Req() request: AuthenticatedRequest,
  ): Promise<StockLabelResponse> {
    return this.useCase.execute(companyId, lotExitId, request.user);
  }
}
