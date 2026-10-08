import { Module } from '@nestjs/common';
import { AuthModule } from '../../common/auth/module';
import { CreateProductController } from './use-cases/create/controller';
import { CreateProductUseCase } from './use-cases/create/use-case';
import { ListProductsController } from './use-cases/list/controller';
import { ListProductsUseCase } from './use-cases/list/use-case';

@Module({
  imports: [AuthModule],
  controllers: [CreateProductController, ListProductsController],
  providers: [CreateProductUseCase, ListProductsUseCase],
})
export class ProductsModule {}
