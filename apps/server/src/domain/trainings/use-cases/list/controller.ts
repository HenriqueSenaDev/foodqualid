import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../../../../common/auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../../../../common/auth/roles.guard';
import { ListTrainingsResponse, ListTrainingsUseCase } from './use-case';

@Controller('companies/:companyId/trainings')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.CONSULTANT)
export class ListTrainingsController {
  constructor(private readonly listTrainings: ListTrainingsUseCase) {}

  @Get()
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
  ): Promise<ListTrainingsResponse> {
    return this.listTrainings.execute(companyId);
  }
}
