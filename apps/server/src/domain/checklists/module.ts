import { Module } from '@nestjs/common';
import { AuthModule } from '../../common/auth/module';
import { CreateChecklistController } from './use-cases/create/controller';
import { CreateChecklistUseCase } from './use-cases/create/use-case';
import { ListChecklistsController } from './use-cases/list/controller';
import { ListChecklistsUseCase } from './use-cases/list/use-case';
import { GetChecklistController } from './use-cases/detail/controller';
import { GetChecklistUseCase } from './use-cases/detail/use-case';
import { GetChecklistTemplateController } from './use-cases/template/controller';
import { GetChecklistTemplateUseCase } from './use-cases/template/use-case';
import { UpdateChecklistController } from './use-cases/update/controller';
import { UpdateChecklistUseCase } from './use-cases/update/use-case';

@Module({
  imports: [AuthModule],
  controllers: [
    CreateChecklistController,
    ListChecklistsController,
    GetChecklistTemplateController,
    GetChecklistController,
    UpdateChecklistController,
  ],
  providers: [
    CreateChecklistUseCase,
    ListChecklistsUseCase,
    GetChecklistUseCase,
    GetChecklistTemplateUseCase,
    UpdateChecklistUseCase,
  ],
})
export class ChecklistsModule {}
