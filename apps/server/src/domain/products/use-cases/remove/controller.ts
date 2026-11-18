import {
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from '../../../../common/auth/jwt-auth.guard';
import { RemoveProductUseCase } from './use-case';
import { Roles, RolesGuard } from '../../../../common/auth/roles.guard';
import { UserRole } from '@prisma/client';

@Controller('companies/:companyId/products')
export class RemoveProductController {
  constructor(private readonly removeProduct: RemoveProductUseCase) {}

  @Delete(':productId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CONSULTANT, UserRole.EMPLOYEE)
  async handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<void> {
    await this.removeProduct.execute(companyId, productId, request.user);
  }
}
