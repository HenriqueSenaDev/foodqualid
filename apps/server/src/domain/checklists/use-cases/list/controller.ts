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
import { ChecklistHistoryItem, ListChecklistsUseCase } from './use-case';

@Controller('companies/:companyId/checklists')
export class ListChecklistsController {
  constructor(private readonly listChecklists: ListChecklistsUseCase) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<ChecklistHistoryItem[]> {
    if (
      request.user.role !== UserRole.CONSULTANT &&
      request.user.role !== UserRole.OWNER
    ) {
      throw new ForbiddenException(
        'Apenas consultores e proprietários podem listar checklists',
      );
    }

    return this.listChecklists.execute(
      companyId,
      request.user.sub,
      request.user.role,
    );
  }
}
