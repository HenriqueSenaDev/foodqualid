import { Module } from '@nestjs/common';
import { AuthModule } from '../../common/auth/module';
import { CreateStockLotExitLabelController } from './use-cases/create-lot-exit-label/controller';
import { CreateStockLotExitLabelUseCase } from './use-cases/create-lot-exit-label/use-case';
import { CreateStockPortionLabelController } from './use-cases/create-portion-label/controller';
import { CreateStockPortionLabelUseCase } from './use-cases/create-portion-label/use-case';
import { GetStockLotExitLabelController } from './use-cases/get-lot-exit-label/controller';
import { GetStockLotExitLabelUseCase } from './use-cases/get-lot-exit-label/use-case';
import { GetStockPortionLabelController } from './use-cases/get-portion-label/controller';
import { GetStockPortionLabelUseCase } from './use-cases/get-portion-label/use-case';

@Module({
  imports: [AuthModule],
  controllers: [
    GetStockPortionLabelController,
    CreateStockPortionLabelController,
    GetStockLotExitLabelController,
    CreateStockLotExitLabelController,
  ],
  providers: [
    GetStockPortionLabelUseCase,
    CreateStockPortionLabelUseCase,
    GetStockLotExitLabelUseCase,
    CreateStockLotExitLabelUseCase,
  ],
})
export class StockLabelsModule {}
