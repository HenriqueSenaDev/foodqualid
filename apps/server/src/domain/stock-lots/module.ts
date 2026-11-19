import { Module } from '@nestjs/common';
import { AuthModule } from '../../common/auth/module';
import { CreateStockLotController } from './use-cases/create/controller';
import { CreateStockLotUseCase } from './use-cases/create/use-case';
import { ListStockLotsController } from './use-cases/list/controller';
import { ListStockLotsUseCase } from './use-cases/list/use-case';

@Module({
  imports: [AuthModule],
  controllers: [CreateStockLotController, ListStockLotsController],
  providers: [CreateStockLotUseCase, ListStockLotsUseCase],
})
export class StockLotsModule {}
