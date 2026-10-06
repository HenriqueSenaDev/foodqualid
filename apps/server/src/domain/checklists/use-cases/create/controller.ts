import {
  Body,
  Controller,
  ForbiddenException,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from '../../../../common/auth/jwt-auth.guard';
import { CreateChecklistDto } from './dto';
import { CreateChecklistResponse, CreateChecklistUseCase } from './use-case';

@Controller('companies/:companyId/checklists')
export class CreateChecklistController {
  constructor(private readonly createChecklist: CreateChecklistUseCase) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  handle(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Body() dto: CreateChecklistDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<CreateChecklistResponse> {
    if (request.user.role !== UserRole.CONSULTANT) {
      throw new ForbiddenException(
        'Apenas consultores podem preencher checklists',
      );
    }

    return this.createChecklist.execute(companyId, request.user.sub, dto);
  }
}
