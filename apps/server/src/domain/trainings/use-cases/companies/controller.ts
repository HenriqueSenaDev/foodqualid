import { Controller, Get, Req, UseGuards } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import {
  AuthenticatedRequest,
  JwtAuthGuard,
} from "../../../../common/auth/jwt-auth.guard";
import { PrismaService } from "../../../../common/database/prisma.service";

export interface TrainingCompanyItem {
  id: string;
  name: string;
}

@Controller("trainings/companies")
@UseGuards(JwtAuthGuard)
export class TrainingCompaniesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(
    @Req() request: AuthenticatedRequest,
  ): Promise<TrainingCompanyItem[]> {
    const actor = request.user;

    if (actor.role === UserRole.OWNER) {
      return this.prisma.company.findMany({
        where: {
          ownerId: actor.sub,
          deletedAt: null,
          archivedAt: null,
        },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      });
    }

    if (actor.role === UserRole.EMPLOYEE) {
      const employee = await this.prisma.user.findFirst({
        where: {
          id: actor.sub,
          role: UserRole.EMPLOYEE,
          deletedAt: null,
          employer: { deletedAt: null, archivedAt: null },
        },
        select: {
          employer: { select: { id: true, name: true } },
        },
      });

      return employee?.employer ? [employee.employer] : [];
    }

    if (actor.role === UserRole.CONSULTANT) {
      return this.prisma.company.findMany({
        where: {
          consultantId: actor.sub,
          deletedAt: null,
          archivedAt: null,
        },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      });
    }

    return [];
  }
}
