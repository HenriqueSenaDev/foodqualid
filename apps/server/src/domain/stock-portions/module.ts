import { Module } from '@nestjs/common';
import { AuthModule } from '../../common/auth/module';
import { CreateStockPortionController } from './use-cases/create/controller';
import { CreateStockPortionUseCase } from './use-cases/create/use-case';

@Module({
  imports: [AuthModule],
  controllers: [CreateStockPortionController],
  providers: [CreateStockPortionUseCase],
})
export class StockPortionsModule {}
