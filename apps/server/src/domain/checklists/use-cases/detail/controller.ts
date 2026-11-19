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
import {
  GetChecklistResponse,
  GetChecklistUseCase,
} from './use-case';

@Controller('companies/:companyId/checklists/:checklistId')
export class GetChecklistController {
  constructor(private readonly getChecklist: GetChecklistUseCase) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Param('checklistId', ParseUUIDPipe) checklistId: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<GetChecklistResponse> {
    if (
      request.user.role !== UserRole.CONSULTANT &&
      request.user.role !== UserRole.OWNER
    ) {
      throw new ForbiddenException(
        'Apenas consultores e proprietários podem visualizar checklists',
      );
    }

    return this.getChecklist.execute(
      companyId,
      checklistId,
      request.user.sub,
      request.user.role,
    );
  }
}
