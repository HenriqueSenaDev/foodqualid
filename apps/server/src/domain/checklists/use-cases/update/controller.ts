import {
  Body,
  Controller,
  ForbiddenException,
  Param,
  ParseUUIDPipe,
  Patch,
  Req,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { UserRole } from '@prisma/client';
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from '../../../../common/auth/jwt-auth.guard';
import {
  CHECKLIST_PHOTO_MAX_COUNT,
  CHECKLIST_PHOTO_MAX_SIZE,
} from '../create/photo';
import { UpdateChecklistDto } from './dto';
import { UpdateChecklistResponse, UpdateChecklistUseCase } from './use-case';

@Controller('companies/:companyId/checklists/:checklistId')
export class UpdateChecklistController {
  constructor(private readonly updateChecklist: UpdateChecklistUseCase) {}

  @Patch()
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FilesInterceptor('photos', CHECKLIST_PHOTO_MAX_COUNT, {
      limits: { fileSize: CHECKLIST_PHOTO_MAX_SIZE },
    }),
  )
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Param('checklistId', ParseUUIDPipe) checklistId: string,
    @Body() dto: UpdateChecklistDto,
    @UploadedFiles() photos: Express.Multer.File[] | undefined,
    @Req() request: AuthenticatedRequest,
  ): Promise<UpdateChecklistResponse> {
    if (request.user.role !== UserRole.CONSULTANT) {
      throw new ForbiddenException('Apenas consultores podem editar checklists');
    }

    return this.updateChecklist.execute(
      companyId,
      checklistId,
      request.user.sub,
      dto,
      photos ?? [],
    );
  }
}
