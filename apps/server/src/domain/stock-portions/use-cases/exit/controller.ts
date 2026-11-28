import {
  Controller,
  HttpCode,
  HttpStatus,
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
import { ExitStockPortionUseCase } from './use-case';

@Controller('companies/:companyId/stock/portions/:portionId/exit')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.EMPLOYEE)
export class ExitStockPortionController {
  constructor(private readonly exitStockPortion: ExitStockPortionUseCase) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Param('portionId', ParseUUIDPipe) portionId: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<StockPortionResponse> {
    return this.exitStockPortion.execute(companyId, portionId, request.user);
  }
}
