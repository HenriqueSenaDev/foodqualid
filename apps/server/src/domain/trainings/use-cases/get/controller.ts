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
import { GetTrainingUseCase, TrainingDetails } from "./use-case";

@Controller("companies/:companyId/trainings")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.CONSULTANT, UserRole.OWNER, UserRole.EMPLOYEE)
export class GetTrainingController {
  constructor(private readonly getTraining: GetTrainingUseCase) {}

  @Get(":trainingId")
  handle(
    @Param("companyId", ParseUUIDPipe) companyId: string,
    @Param("trainingId", ParseUUIDPipe) trainingId: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<TrainingDetails> {
    return this.getTraining.execute(companyId, trainingId, request.user);
  }
}
