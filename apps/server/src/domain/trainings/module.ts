import { Module } from "@nestjs/common";
import { AuthModule } from "../../common/auth/module";
import { TrainingCompaniesController } from "./use-cases/companies/controller";
import { CreateTrainingController } from "./use-cases/create/controller";
import { CreateTrainingUseCase } from "./use-cases/create/use-case";
import { DeleteTrainingController } from "./use-cases/delete/controller";
import { DeleteTrainingUseCase } from "./use-cases/delete/use-case";
import { GetTrainingController } from "./use-cases/get/controller";
import { GetTrainingUseCase } from "./use-cases/get/use-case";
import { ListTrainingsController } from "./use-cases/list/controller";
import { ListTrainingsUseCase } from "./use-cases/list/use-case";
import { UpdateTrainingController } from "./use-cases/update/controller";
import { UpdateTrainingUseCase } from "./use-cases/update/use-case";

@Module({
  imports: [AuthModule],
  controllers: [
    CreateTrainingController,
    TrainingCompaniesController,
    ListTrainingsController,
    GetTrainingController,
    UpdateTrainingController,
    DeleteTrainingController,
  ],
  providers: [
    CreateTrainingUseCase,
    ListTrainingsUseCase,
    GetTrainingUseCase,
    UpdateTrainingUseCase,
    DeleteTrainingUseCase,
  ],
})
export class TrainingsModule {}
