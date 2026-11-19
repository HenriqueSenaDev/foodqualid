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
import { StockPortionResponse } from '../../presenter';
import { CreateStockPortionDto } from './dto';
import { CreateStockPortionUseCase } from './use-case';

@Controller('companies/:companyId/stock/lots/:lotId/portions')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.EMPLOYEE)
export class CreateStockPortionController {
  constructor(private readonly createStockPortion: CreateStockPortionUseCase) {}

  @Post()
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Param('lotId', ParseUUIDPipe) lotId: string,
    @Body() dto: CreateStockPortionDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<StockPortionResponse> {
    return this.createStockPortion.execute(companyId, lotId, dto, request.user);
  }
}
