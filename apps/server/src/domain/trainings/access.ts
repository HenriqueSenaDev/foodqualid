import { ForbiddenException, NotFoundException } from "@nestjs/common";
import { Prisma, TrainingStatus, UserRole } from "@prisma/client";
import { TokenPayload } from "../../common/auth/jwt.service";
import { PrismaService } from "../../common/database/prisma.service";

export async function requireTrainingCompany(
  prisma: PrismaService,
  companyId: string,
  actor?: TokenPayload,
) {
  if (!actor || actor.role === UserRole.CONSULTANT) {
    const company = await prisma.company.findFirst({
      where: { id: companyId, deletedAt: null },
      select: { id: true, name: true },
    });
    if (!company) {
      throw new NotFoundException("Empresa não encontrada");
    }
    return company;
  }

  if (actor.role === UserRole.OWNER) {
    const company = await prisma.company.findFirst({
      where: { id: companyId, ownerId: actor.sub, deletedAt: null },
      select: { id: true, name: true },
    });
    if (!company) {
      throw new NotFoundException("Empresa não encontrada");
    }
    return company;
  }

  if (actor.role === UserRole.EMPLOYEE) {
    const employee = await prisma.user.findFirst({
      where: {
        id: actor.sub,
        role: UserRole.EMPLOYEE,
        companyId,
        deletedAt: null,
        employer: { deletedAt: null },
      },
      select: {
        id: true,
        employer: { select: { id: true, name: true } },
      },
    });
    if (!employee || !employee.employer) {
      throw new NotFoundException("Empresa não encontrada");
    }
    return employee.employer;
  }

  throw new ForbiddenException("Acesso aos treinamentos não permitido");
}

export function trainingAccessScope(
  actor?: TokenPayload,
): Prisma.TrainingWhereInput {
  if (actor?.role === UserRole.EMPLOYEE) {
    return {
      OR: [
        { status: TrainingStatus.SCHEDULED },
        { participants: { some: { employeeId: actor.sub } } },
      ],
    };
  }

  return {};
}
