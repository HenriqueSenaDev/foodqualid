import {
  Body,
  Controller,
  Param,
  ParseUUIDPipe,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from '../../../../common/auth/jwt-auth.guard';
import { UpdateProductDto } from './dto';
import { Roles, RolesGuard } from '../../../../common/auth/roles.guard';
import { UserRole } from '@prisma/client';
import { UpdatedProduct, UpdateProductUseCase } from './use-case';

@Controller('companies/:companyId/products')
export class UpdateProductController {
  constructor(private readonly updateProduct: UpdateProductUseCase) {}

  @Patch(':productId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CONSULTANT, UserRole.EMPLOYEE)
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: UpdateProductDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<UpdatedProduct> {
    return this.updateProduct.execute(companyId, productId, dto, request.user);
  }
}
