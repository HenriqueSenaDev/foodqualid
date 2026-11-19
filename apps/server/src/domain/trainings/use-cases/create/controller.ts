import {
  Body,
  Controller,
  Param,
  ParseUUIDPipe,
  Post,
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
import { CreateTrainingDto } from './dto';
import { CreateTrainingUseCase } from './use-case';

@Controller('companies/:companyId/trainings')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.CONSULTANT)
export class CreateTrainingController {
  constructor(private readonly createTraining: CreateTrainingUseCase) {}

  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: TRAINING_MATERIAL_MAX_SIZE },
    }),
  )
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Body() dto: CreateTrainingDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Req() request: AuthenticatedRequest,
  ): Promise<TrainingDetails> {
    return this.createTraining.execute(companyId, dto, file, request.user);
  }
}
