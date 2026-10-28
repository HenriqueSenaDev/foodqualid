import {
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../../../../common/auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../../../../common/auth/roles.guard';
import { DeleteTrainingUseCase } from './use-case';

@Controller('companies/:companyId/trainings')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.CONSULTANT)
export class DeleteTrainingController {
  constructor(private readonly deleteTraining: DeleteTrainingUseCase) {}

  @Delete(':trainingId')
  @HttpCode(HttpStatus.NO_CONTENT)
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Param('trainingId', ParseUUIDPipe) trainingId: string,
  ): Promise<void> {
    return this.deleteTraining.execute(companyId, trainingId);
  }
}
