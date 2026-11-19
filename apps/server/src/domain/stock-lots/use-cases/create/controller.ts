import { Body, Controller, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { AuthenticatedRequest, JwtAuthGuard } from '../../../../common/auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../../../../common/auth/roles.guard';
import { StockLotResponse } from '../../presenter';
import { CreateStockLotDto } from './dto';
import { CreateStockLotUseCase } from './use-case';

@Controller('companies/:companyId/stock/lots')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.EMPLOYEE)
export class CreateStockLotController {
  constructor(private readonly createStockLot: CreateStockLotUseCase) {}

  @Post()
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Body() dto: CreateStockLotDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<StockLotResponse> {
    return this.createStockLot.execute(companyId, dto, request.user);
  }
}
