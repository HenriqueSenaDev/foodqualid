import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Req,
  UseGuards,
} from '@nestjs/common';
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
    return this.listChecklists.execute(companyId, request.user);
  }
}
