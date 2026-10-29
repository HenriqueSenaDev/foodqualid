import {
  Controller,
  Get,
  Injectable,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Req,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from '../../common/auth/jwt-auth.guard';
import { TokenPayload } from '../../common/auth/jwt.service';
import { PrismaService } from '../../common/database/prisma.service';
import { StorageService } from '../../shared/storage/storage.service';
import { requireChecklistCompany, visibleAnswer } from './read-access';

@Injectable()
export class ReadChecklistUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async execute(companyId: string, checklistId: string, actor: TokenPayload) {
    const company = await requireChecklistCompany(
      this.prisma,
      companyId,
      actor,
    );
    const checklist = await this.prisma.checklist.findFirst({
      where: { id: checklistId, companyId },
      include: {
        answers: {
          where: visibleAnswer,
          include: { item: { include: { category: true } }, storageFile: true },
          orderBy: { itemId: 'asc' },
        },
      },
    });
    if (!checklist) throw new NotFoundException('Checklist não encontrado');
    const categories = new Map<
      string,
      {
        id: string;
        name: string;
        items: {
          id: string;
          statement: string;
          answer: string;
          notes: string | null;
          photo: { url: string | null; unavailable: boolean } | null;
        }[];
      }
    >();
    for (const answer of checklist.answers) {
      const category = answer.item.category;
      if (!categories.has(category.id))
        categories.set(category.id, {
          id: category.id,
          name: category.name,
          items: [],
        });
      let photo: { url: string | null; unavailable: boolean } | null = null;
      if (answer.storageFile && !answer.storageFile.deletedAt) {
        try {
          const signed = await this.storage.generatePresignedDownloadUrl({
            key: answer.storageFile.externalId,
          });
          photo = { url: signed.downloadUrl, unavailable: false };
        } catch {
          photo = { url: null, unavailable: true };
        }
      }
      categories.get(category.id)!.items.push({
        id: answer.itemId,
        statement: answer.item.statement,
        answer: answer.type,
        notes: answer.notes,
        photo,
      });
    }
    // PDF generation/association belongs to the dependent task; no substitute artifact.
    return {
      id: checklist.id,
      createdAt: checklist.createdAt,
      company,
      categories: [...categories.values()],
      report: { available: false as const, url: null },
    };
  }
}

@Controller()
@UseGuards(JwtAuthGuard)
export class ReadChecklistController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly detail: ReadChecklistUseCase,
  ) {}

  @Get('checklists/companies')
  companies(@Req() req: AuthenticatedRequest) {
    if (req.user.role !== UserRole.OWNER)
      throw new ForbiddenException(
        'Apenas proprietários podem consultar suas empresas',
      );
    return this.prisma.company.findMany({
      where: { ownerId: req.user.sub, deletedAt: null, archivedAt: null },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
  }

  @Get('companies/:companyId/checklists/access')
  async access(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    const company = await requireChecklistCompany(
      this.prisma,
      companyId,
      req.user,
    );
    return { company, canManage: req.user.role === UserRole.CONSULTANT };
  }

  @Get('companies/:companyId/checklists/:checklistId')
  get(
    @Param('companyId', ParseUUIDPipe) companyId: string,
    @Param('checklistId', ParseUUIDPipe) checklistId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.detail.execute(companyId, checklistId, req.user);
  }
}
