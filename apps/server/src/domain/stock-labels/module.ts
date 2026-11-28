import { Module } from '@nestjs/common';
import { AuthModule } from '../../common/auth/module';
import { CreateStockLotExitLabelController } from './use-cases/create-lot-exit-label/controller';
import { CreateStockLotExitLabelUseCase } from './use-cases/create-lot-exit-label/use-case';
import { CreateStockPortionLabelController } from './use-cases/create-portion-label/controller';
import { CreateStockPortionLabelUseCase } from './use-cases/create-portion-label/use-case';
import { GetStockLabelController } from './use-cases/get-label/controller';
import { GetStockLabelUseCase } from './use-cases/get-label/use-case';
import { GetStockLotExitLabelController } from './use-cases/get-lot-exit-label/controller';
import { GetStockLotExitLabelUseCase } from './use-cases/get-lot-exit-label/use-case';
import { GetStockPortionLabelController } from './use-cases/get-portion-label/controller';
import { GetStockPortionLabelUseCase } from './use-cases/get-portion-label/use-case';
import { ListStockLabelHistoryController } from './use-cases/list-history/controller';
import { ListStockLabelHistoryUseCase } from './use-cases/list-history/use-case';
import { ListPendingStockLabelsController } from './use-cases/list-pending/controller';
import { ListPendingStockLabelsUseCase } from './use-cases/list-pending/use-case';

@Module({
  imports: [AuthModule],
  controllers: [
    GetStockPortionLabelController,
    CreateStockPortionLabelController,
    GetStockLotExitLabelController,
    CreateStockLotExitLabelController,
    ListPendingStockLabelsController,
    ListStockLabelHistoryController,
    GetStockLabelController,
  ],
  providers: [
    GetStockPortionLabelUseCase,
    CreateStockPortionLabelUseCase,
    GetStockLotExitLabelUseCase,
    CreateStockLotExitLabelUseCase,
    ListPendingStockLabelsUseCase,
    ListStockLabelHistoryUseCase,
    GetStockLabelUseCase,
  ],
})
export class StockLabelsModule {}
