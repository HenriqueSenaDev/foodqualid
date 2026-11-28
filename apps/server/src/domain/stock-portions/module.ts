import { Module } from '@nestjs/common';
import { AuthModule } from '../../common/auth/module';
import { CreateStockPortionController } from './use-cases/create/controller';
import { CreateStockPortionUseCase } from './use-cases/create/use-case';
import { ExitStockPortionController } from './use-cases/exit/controller';
import { ExitStockPortionUseCase } from './use-cases/exit/use-case';
import { ListStockPortionsController } from './use-cases/list/controller';
import { ListStockPortionsUseCase } from './use-cases/list/use-case';

@Module({
  imports: [AuthModule],
  controllers: [
    CreateStockPortionController,
    ListStockPortionsController,
    ExitStockPortionController,
  ],
  providers: [
    CreateStockPortionUseCase,
    ListStockPortionsUseCase,
    ExitStockPortionUseCase,
  ],
})
export class StockPortionsModule {}
