import { Module } from '@nestjs/common';
import { CreateChecklistCategoryController } from './use-cases/create/controller';
import { CreateChecklistCategoryUseCase } from './use-cases/create/use-case';
import { ListChecklistCategoriesController } from './use-cases/list/controller';
import { ListChecklistCategoriesUseCase } from './use-cases/list/use-case';

@Module({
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
