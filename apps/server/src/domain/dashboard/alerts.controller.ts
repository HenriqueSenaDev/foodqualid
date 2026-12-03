import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Req,
  UseGuards,
} from "@nestjs/common";
import { UserRole } from "@prisma/client";
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from "../../common/auth/jwt-auth.guard";
import { Roles, RolesGuard } from "../../common/auth/roles.guard";
import { CompanyAlertsService } from "./company-alerts.service";

@Controller("alerts")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.CONSULTANT, UserRole.EMPLOYEE)
export class AlertsController {
  constructor(private readonly alerts: CompanyAlertsService) {}

  @Get()
  list(@Req() request: AuthenticatedRequest) {
    return this.alerts.execute(request.user);
  }

  @Get("companies/:companyId")
  company(
    @Req() request: AuthenticatedRequest,
    @Param("companyId", ParseUUIDPipe) companyId: string,
  ) {
    return this.alerts.execute(request.user, companyId);
  }
}
