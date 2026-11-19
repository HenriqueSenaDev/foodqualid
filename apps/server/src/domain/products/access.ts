import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { TokenPayload } from '../../common/auth/jwt.service';
import { PrismaService } from '../../common/database/prisma.service';

export async function ensureProductCompanyAccess(
  prisma: PrismaService,
  companyId: string,
  actor: TokenPayload,
) {
  if (actor.role !== UserRole.EMPLOYEE) {
    throw new ForbiddenException('Apenas funcionários podem operar o estoque');
  }

  const company = await prisma.company.findFirst({
    where: {
      id: companyId,
      deletedAt: null,
      employees: { some: { id: actor.sub, deletedAt: null } },
    },
    select: { id: true, name: true },
  });

  if (!company) {
    throw new NotFoundException('Empresa não encontrada');
  }

  return company;
}
