import { NotFoundException } from '@nestjs/common';
import { Prisma, UserRole } from '@prisma/client';
import { TokenPayload } from '../../common/auth/jwt.service';
import { PrismaService } from '../../common/database/prisma.service';

const COMPANY_SCOPE_BY_ROLE: Record<
  UserRole,
  (userId: string) => Prisma.CompanyWhereInput
> = {
  [UserRole.CONSULTANT]: (userId) => ({ consultantId: userId }),
  [UserRole.OWNER]: (userId) => ({ ownerId: userId }),
  [UserRole.EMPLOYEE]: (userId) => ({
    employees: {
      some: { id: userId, deletedAt: null },
    },
  }),
};

export async function ensureProductCompanyAccess(
  prisma: PrismaService,
  companyId: string,
  actor: TokenPayload,
) {
  const actorScope = COMPANY_SCOPE_BY_ROLE[actor.role](actor.sub);

  const company = await prisma.company.findFirst({
    where: { id: companyId, deletedAt: null, ...actorScope },
    select: { id: true, name: true },
  });

  if (!company) {
    throw new NotFoundException('Empresa não encontrada');
  }

  return company;
}
