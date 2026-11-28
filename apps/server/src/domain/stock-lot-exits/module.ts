import { Module } from '@nestjs/common';
import { AuthModule } from '../../common/auth/module';
import { CreateStockLotExitController } from './use-cases/create/controller';
import { CreateStockLotExitUseCase } from './use-cases/create/use-case';

@Module({
  imports: [AuthModule],
  controllers: [CreateStockLotExitController],
  providers: [CreateStockLotExitUseCase],
})
export class StockLotExitsModule {}
