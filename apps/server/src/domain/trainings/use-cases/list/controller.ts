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
} from "../../../../common/auth/jwt-auth.guard";
import { Roles, RolesGuard } from "../../../../common/auth/roles.guard";
import { ListTrainingsResponse, ListTrainingsUseCase } from "./use-case";

@Controller("companies/:companyId/trainings")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.CONSULTANT, UserRole.OWNER, UserRole.EMPLOYEE)
export class ListTrainingsController {
  constructor(private readonly listTrainings: ListTrainingsUseCase) {}

  @Get()
  handle(
    @Param("companyId", ParseUUIDPipe) companyId: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<ListTrainingsResponse> {
    return this.listTrainings.execute(companyId, request.user);
  }
}
