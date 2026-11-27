import {
  Body,
  Controller,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from '../../../../common/auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../../../../common/auth/roles.guard';
import { StockLotExitResponse } from '../../presenter';
import { CreateStockLotExitDto } from './dto';
import { CreateStockLotExitUseCase } from './use-case';

@Controller('companies/:companyId/stock/lots/:lotId/exits')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.EMPLOYEE)
export class CreateStockLotExitController {
  constructor(private readonly createStockLotExit: CreateStockLotExitUseCase) {}

  @Post()
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Param('lotId', ParseUUIDPipe) lotId: string,
    @Body() dto: CreateStockLotExitDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<StockLotExitResponse> {
    return this.createStockLotExit.execute(companyId, lotId, dto, request.user);
  }
}
