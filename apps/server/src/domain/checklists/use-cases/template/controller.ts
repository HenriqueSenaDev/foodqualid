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
  ChecklistTemplateResponse,
  GetChecklistTemplateUseCase,
} from './use-case';

@Controller('companies/:companyId/checklists/template')
export class GetChecklistTemplateController {
  constructor(private readonly getTemplate: GetChecklistTemplateUseCase) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<ChecklistTemplateResponse> {
    if (request.user.role !== UserRole.CONSULTANT) {
      throw new ForbiddenException(
        'Apenas consultores podem preencher checklists',
      );
    }

    return this.getTemplate.execute(companyId, request.user.sub);
  }
}
