import { Module } from '@nestjs/common';
import { AuthModule } from '../../common/auth/module';
import { CreateChecklistCategoryController } from './use-cases/create/controller';
import { CreateChecklistCategoryUseCase } from './use-cases/create/use-case';
import { ListChecklistCategoriesController } from './use-cases/list/controller';
import { ListChecklistCategoriesUseCase } from './use-cases/list/use-case';
import { GetChecklistCategoryController } from './use-cases/detail/controller';
import { GetChecklistCategoryUseCase } from './use-cases/detail/use-case';
import { DeleteChecklistCategoryController } from './use-cases/remove/controller';
import { DeleteChecklistCategoryUseCase } from './use-cases/remove/use-case';
import { UpdateChecklistCategoryController } from './use-cases/update/controller';
import { UpdateChecklistCategoryUseCase } from './use-cases/update/use-case';

@Module({
  imports: [AuthModule],
  controllers: [
    CreateChecklistCategoryController,
    ListChecklistCategoriesController,
    GetChecklistCategoryController,
    UpdateChecklistCategoryController,
    DeleteChecklistCategoryController,
  ],
  providers: [
    CreateChecklistCategoryUseCase,
    ListChecklistCategoriesUseCase,
    GetChecklistCategoryUseCase,
    UpdateChecklistCategoryUseCase,
    DeleteChecklistCategoryUseCase,
  ],
})
export class ChecklistCategoriesModule {}
