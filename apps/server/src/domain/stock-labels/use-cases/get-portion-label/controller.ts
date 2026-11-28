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
import { GetStockPortionLabelUseCase } from './use-case';

@Controller('companies/:companyId/stock/portions/:portionId/label')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.EMPLOYEE)
export class GetStockPortionLabelController {
  constructor(private readonly useCase: GetStockPortionLabelUseCase) {}

  @Get()
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Param('portionId', ParseUUIDPipe) portionId: string,

    @Req() request: AuthenticatedRequest,
  ): Promise<StockLabelResponse> {
    return this.useCase.execute(companyId, portionId, request.user);
  }
}
