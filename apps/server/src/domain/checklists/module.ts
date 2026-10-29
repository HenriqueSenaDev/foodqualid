import { Module } from '@nestjs/common';
import { AuthModule } from '../../common/auth/module';
import { CreateChecklistController } from './use-cases/create/controller';
import { CreateChecklistUseCase } from './use-cases/create/use-case';
import { ListChecklistsController } from './use-cases/list/controller';
import { ListChecklistsUseCase } from './use-cases/list/use-case';
import { GetChecklistTemplateController } from './use-cases/template/controller';
import { GetChecklistTemplateUseCase } from './use-cases/template/use-case';

import {
  ReadChecklistController,
  ReadChecklistUseCase,
} from './read.controller';

@Module({
  imports: [AuthModule],
  controllers: [
    CreateChecklistController,
    ListChecklistsController,
    GetChecklistTemplateController,
    ReadChecklistController,
  ],
  providers: [
    CreateChecklistUseCase,
    ListChecklistsUseCase,
    GetChecklistTemplateUseCase,
    ReadChecklistUseCase,
  ],
})
export class ChecklistsModule {}
