import {
  Body,
  Controller,
  ForbiddenException,
  Param,
  ParseUUIDPipe,
  Post,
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
import { CreateChecklistDto } from './dto';
import { CHECKLIST_PHOTO_MAX_COUNT, CHECKLIST_PHOTO_MAX_SIZE } from './photo';
import { CreateChecklistResponse, CreateChecklistUseCase } from './use-case';

@Controller('companies/:companyId/checklists')
export class CreateChecklistController {
  constructor(private readonly createChecklist: CreateChecklistUseCase) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FilesInterceptor('photos', CHECKLIST_PHOTO_MAX_COUNT, {
      limits: { fileSize: CHECKLIST_PHOTO_MAX_SIZE },
    }),
  )
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Body() dto: CreateChecklistDto,
    @UploadedFiles() photos: Express.Multer.File[] | undefined,
    @Req() request: AuthenticatedRequest,
  ): Promise<CreateChecklistResponse> {
    if (request.user.role !== UserRole.CONSULTANT) {
      throw new ForbiddenException(
        'Apenas consultores podem preencher checklists',
      );
    }

    return this.createChecklist.execute(
      companyId,
      request.user.sub,
      dto,
      photos ?? [],
    );
  }
}
