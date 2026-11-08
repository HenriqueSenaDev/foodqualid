import { Module } from '@nestjs/common';
import { AuthModule } from '../../common/auth/module';
import { CreateProductController } from './use-cases/create/controller';
import { CreateProductUseCase } from './use-cases/create/use-case';
import { ListProductsController } from './use-cases/list/controller';
import { ListProductsUseCase } from './use-cases/list/use-case';
import { RemoveProductController } from './use-cases/remove/controller';
import { RemoveProductUseCase } from './use-cases/remove/use-case';
import { UpdateProductController } from './use-cases/update/controller';
import { UpdateProductUseCase } from './use-cases/update/use-case';

@Module({
  imports: [AuthModule],
  controllers: [
    CreateProductController,
    ListProductsController,
    UpdateProductController,
    RemoveProductController,
  ],
  providers: [
    CreateProductUseCase,
    ListProductsUseCase,
    UpdateProductUseCase,
    RemoveProductUseCase,
  ],
})
export class ProductsModule {}
