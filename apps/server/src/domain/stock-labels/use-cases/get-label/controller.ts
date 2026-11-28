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
import { GetStockLabelUseCase } from './use-case';

@Controller('companies/:companyId/stock/labels/:labelId')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.EMPLOYEE)
export class GetStockLabelController {
  constructor(private readonly useCase: GetStockLabelUseCase) {}

  @Get()
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Param('labelId', ParseUUIDPipe) labelId: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<StockLabelResponse> {
    return this.useCase.execute(companyId, labelId, request.user);
  }
}
