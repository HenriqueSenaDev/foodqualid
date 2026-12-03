import { AlertsController } from "./alerts.controller";
import { CompanyAlertsService } from "./company-alerts.service";
import { Module } from "@nestjs/common";
import { AuthModule } from "../../common/auth/module";
import { GetOwnerDashboardController } from "./use-cases/owner/controller";
import { GetOwnerDashboardUseCase } from "./use-cases/owner/use-case";

@Module({
  imports: [AuthModule],
  controllers: [GetOwnerDashboardController, AlertsController],
  providers: [GetOwnerDashboardUseCase, CompanyAlertsService],
})
export class DashboardModule {}
