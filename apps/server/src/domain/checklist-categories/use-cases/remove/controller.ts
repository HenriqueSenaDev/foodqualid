import {
  Controller,
  Delete,
  ForbiddenException,
  Param,
  ParseUUIDPipe,
  Req,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from '../../../../common/auth/jwt-auth.guard';
import { DeleteChecklistCategoryUseCase } from './use-case';

@Controller('companies/:companyId/checklist-categories/:categoryId')
@UseGuards(JwtAuthGuard)
export class DeleteChecklistCategoryController {
  constructor(private readonly deleteCategory: DeleteChecklistCategoryUseCase) {}

  @Delete()
  async handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Param('categoryId', ParseUUIDPipe) categoryId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    if (request.user.role !== UserRole.CONSULTANT) {
      throw new ForbiddenException('Apenas consultores podem excluir categorias de checklist');
    }
    await this.deleteCategory.execute(companyId, request.user.sub, categoryId);
    return { success: true };
  }
}
