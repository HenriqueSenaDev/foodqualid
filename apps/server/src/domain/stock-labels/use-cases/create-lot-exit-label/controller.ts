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
import { CreateStockLotExitLabelUseCase } from './use-case';

@Controller('companies/:companyId/stock/lot-exits/:lotExitId/label')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.EMPLOYEE)
export class CreateStockLotExitLabelController {
  constructor(private readonly useCase: CreateStockLotExitLabelUseCase) {}

  @Post()
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Param('lotExitId', ParseUUIDPipe) lotExitId: string,
    @Body() dto: CreateStockLabelDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<StockLabelResponse> {
    return this.useCase.execute(companyId, lotExitId, dto, request.user);
  }
}
