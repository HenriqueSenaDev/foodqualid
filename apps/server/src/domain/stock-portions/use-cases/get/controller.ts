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
import { GetStockPortionUseCase } from './use-case';

@Controller('companies/:companyId/stock/portions/:portionId')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.EMPLOYEE)
export class GetStockPortionController {
  constructor(private readonly getStockPortion: GetStockPortionUseCase) {}

  @Get()
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Param('portionId', ParseUUIDPipe) portionId: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<StockPortionResponse> {
    return this.getStockPortion.execute(companyId, portionId, request.user);
  }
}
