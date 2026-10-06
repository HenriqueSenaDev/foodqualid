import {
  Body,
  Controller,
  ForbiddenException,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from '../../../../common/auth/jwt-auth.guard';
import { CreateChecklistCategoryDto } from './dto';
import {
  CreateChecklistCategoryResponse,
  CreateChecklistCategoryUseCase,
} from './use-case';

@Controller('companies/:companyId/checklist-categories')
export class CreateChecklistCategoryController {
  constructor(
    private readonly createCategory: CreateChecklistCategoryUseCase,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  handle(
    @Param('companyId') companyId: string,
    @Body() dto: CreateChecklistCategoryDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<CreateChecklistCategoryResponse> {
    if (request.user.role !== UserRole.CONSULTANT) {
      throw new ForbiddenException(
        'Apenas consultores podem cadastrar categorias de checklist',
      );
    }

    return this.createCategory.execute(companyId, request.user.sub, dto);
  }
}
