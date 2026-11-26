import {
  Body,
  Controller,
  ForbiddenException,
  Param,
  ParseUUIDPipe,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from '../../../../common/auth/jwt-auth.guard';
import { UpdateChecklistCategoryDto } from './dto';
import { UpdateChecklistCategoryUseCase } from './use-case';

@Controller('companies/:companyId/checklist-categories/:categoryId')
@UseGuards(JwtAuthGuard)
export class UpdateChecklistCategoryController {
  constructor(private readonly updateCategory: UpdateChecklistCategoryUseCase) {}

  @Patch()
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Param('categoryId', ParseUUIDPipe) categoryId: string,
    @Body() dto: UpdateChecklistCategoryDto,
    @Req() request: AuthenticatedRequest,
  ) {
    if (request.user.role !== UserRole.CONSULTANT) {
      throw new ForbiddenException('Apenas consultores podem atualizar categorias de checklist');
    }
    return this.updateCategory.execute(companyId, request.user.sub, categoryId, dto);
  }
}
