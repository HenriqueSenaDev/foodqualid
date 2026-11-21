import {
  Controller,
  ForbiddenException,
  Get,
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
import { GetChecklistCategoryUseCase } from './use-case';

@Controller('companies/:companyId/checklist-categories/:categoryId')
@UseGuards(JwtAuthGuard)
export class GetChecklistCategoryController {
  constructor(private readonly getCategory: GetChecklistCategoryUseCase) {}

  @Get()
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Param('categoryId', ParseUUIDPipe) categoryId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    if (request.user.role !== UserRole.CONSULTANT) {
      throw new ForbiddenException('Apenas consultores podem consultar categorias de checklist');
    }
    return this.getCategory.execute(companyId, request.user.sub, categoryId);
  }
}
