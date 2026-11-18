import { Body, Controller, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { AuthenticatedRequest, JwtAuthGuard } from '../../../../common/auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../../../../common/auth/roles.guard';
import { UserRole } from '@prisma/client';
import { CreateProductDto } from './dto';
import { CreateProductResponse, CreateProductUseCase } from './use-case';

@Controller('companies/:companyId/products')
export class CreateProductController {
  constructor(private readonly createProduct: CreateProductUseCase) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CONSULTANT, UserRole.EMPLOYEE)
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Body() dto: CreateProductDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<CreateProductResponse> {
    return this.createProduct.execute(companyId, dto, request.user);
  }
}
