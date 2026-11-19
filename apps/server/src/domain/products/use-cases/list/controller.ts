import { Controller, Get, Param, ParseUUIDPipe, Req, UseGuards } from '@nestjs/common';
import { AuthenticatedRequest, JwtAuthGuard } from '../../../../common/auth/jwt-auth.guard';
import { ListProductsUseCase, ProductListItem } from './use-case';

@Controller('companies/:companyId/products')
export class ListProductsController {
  constructor(private readonly listProducts: ListProductsUseCase) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<ProductListItem[]> {
    return this.listProducts.execute(companyId, request.user);
  }
}
