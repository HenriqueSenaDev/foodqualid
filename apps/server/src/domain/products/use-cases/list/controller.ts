import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../../common/auth/jwt-auth.guard';
import { ListProductsUseCase, ProductListItem } from './use-case';

@Controller('companies/:companyId/products')
export class ListProductsController {
  constructor(private readonly listProducts: ListProductsUseCase) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  handle(@Param('companyId') companyId: string): Promise<ProductListItem[]> {
    return this.listProducts.execute(companyId);
  }
}
