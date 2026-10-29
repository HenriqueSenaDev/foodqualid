import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../../common/database/prisma.service';
import { TokenPayload } from '../../common/auth/jwt.service';

export function companyReadScope(actor: TokenPayload) {
  if (actor.role === UserRole.OWNER) return { ownerId: actor.sub };
  if (actor.role === UserRole.CONSULTANT) return { consultantId: actor.sub };
  throw new ForbiddenException('Acesso aos checklists não permitido');
}

export async function requireChecklistCompany(
  prisma: PrismaService,
  companyId: string,
  actor: TokenPayload,
) {
  const company = await prisma.company.findFirst({
    where: { id: companyId, ...companyReadScope(actor), deletedAt: null },
    select: { id: true, name: true },
  });
  if (!company) throw new NotFoundException('Empresa não encontrada');
  return company;
}

export const visibleAnswer = {
  item: { deletedAt: null, category: { deletedAt: null } },
} as const;
