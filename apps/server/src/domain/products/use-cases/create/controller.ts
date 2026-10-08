import { Body, Controller, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../../common/auth/jwt-auth.guard';
import { CreateProductDto } from './dto';
import { CreateProductResponse, CreateProductUseCase } from './use-case';

@Controller('companies/:companyId/products')
export class CreateProductController {
  constructor(private readonly createProduct: CreateProductUseCase) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  handle(
    @Param('companyId') companyId: string,
    @Body() dto: CreateProductDto,
  ): Promise<CreateProductResponse> {
    return this.createProduct.execute(companyId, dto);
  }
}
