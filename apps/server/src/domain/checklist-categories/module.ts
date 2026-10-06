import { Module } from '@nestjs/common';
import { AuthModule } from '../../common/auth/module';
import { CreateChecklistCategoryController } from './use-cases/create/controller';
import { CreateChecklistCategoryUseCase } from './use-cases/create/use-case';
import { ListChecklistCategoriesController } from './use-cases/list/controller';
import { ListChecklistCategoriesUseCase } from './use-cases/list/use-case';

@Module({
  imports: [AuthModule],
  controllers: [
    CreateChecklistCategoryController,
    ListChecklistCategoriesController,
  ],
  providers: [
    CreateChecklistCategoryUseCase,
    ListChecklistCategoriesUseCase,
  ],
})
export class ChecklistCategoriesModule {}
