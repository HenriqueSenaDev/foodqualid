import {
  Controller,
  ForbiddenException,
  Get,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from '../../../../common/auth/jwt-auth.guard';
import {
  ListChecklistCategoriesResponse,
  ListChecklistCategoriesUseCase,
} from './use-case';

@Controller('companies/:companyId/checklist-categories')
export class ListChecklistCategoriesController {
  constructor(
    private readonly listCategories: ListChecklistCategoriesUseCase,
  ) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  handle(
    @Param('companyId') companyId: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<ListChecklistCategoriesResponse> {
    if (request.user.role !== UserRole.CONSULTANT) {
      throw new ForbiddenException(
        'Apenas consultores podem listar categorias de checklist',
      );
    }

    return this.listCategories.execute(companyId, request.user.sub);
  }
}
