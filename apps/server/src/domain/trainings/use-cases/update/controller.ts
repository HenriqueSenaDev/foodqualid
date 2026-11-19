import {
  Body,
  Controller,
  Param,
  ParseUUIDPipe,
  Patch,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UserRole } from '@prisma/client';
import { AuthenticatedRequest, JwtAuthGuard } from '../../../../common/auth/jwt-auth.guard';
import { Roles, RolesGuard } from '../../../../common/auth/roles.guard';
import { TRAINING_MATERIAL_MAX_SIZE } from '../../material';
import { TrainingDetails } from '../get/use-case';
import { UpdateTrainingDto } from './dto';
import { UpdateTrainingUseCase } from './use-case';

@Controller('companies/:companyId/trainings')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.CONSULTANT)
export class UpdateTrainingController {
  constructor(private readonly updateTraining: UpdateTrainingUseCase) {}

  @Patch(':trainingId')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: TRAINING_MATERIAL_MAX_SIZE },
    }),
  )
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Param('trainingId', ParseUUIDPipe) trainingId: string,
    @Body() dto: UpdateTrainingDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Req() request: AuthenticatedRequest,
  ): Promise<TrainingDetails> {
    return this.updateTraining.execute(companyId, trainingId, dto, file, request.user);
  }
}
