import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, UserRole } from '@prisma/client';
import { PrismaService } from '../../../common/database/prisma.service';
import { TokenPayload } from '../../../common/auth/jwt.service';
import { EmployeeDetailsDto } from '../create/dto';

const employeeSelect = {
  id: true,
  fullName: true,
  email: true,
  jobTitle: true,
  companyId: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

type EmployeeRecord = Prisma.UserGetPayload<{ select: typeof employeeSelect }>;
const presentEmployee = ({ fullName, ...employee }: EmployeeRecord) => ({
  ...employee,
  name: fullName,
});

@Injectable()
export class ManageEmployeesUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async list(actor: TokenPayload, companyId?: string) {
    if (actor.role !== UserRole.OWNER && actor.role !== UserRole.CONSULTANT) {
      throw new ForbiddenException('Acesso à equipe não permitido');
    }
    if (actor.role === UserRole.CONSULTANT && !companyId) {
      throw new BadRequestException('Informe a empresa');
    }
    const company = await this.prisma.company.findFirst({
      where: {
        ...(companyId ? { id: companyId } : {}),
        deletedAt: null,
        ...(actor.role === UserRole.OWNER
          ? { ownerId: actor.sub, owner: { deletedAt: null } }
          : { consultantId: actor.sub, consultant: { deletedAt: null } }),
      },
      select: { id: true, name: true },
    });
    if (!company)
      throw new ForbiddenException('Empresa não disponível para este usuário');
    const employees = await this.prisma.user.findMany({
      where: {
        companyId: company.id,
        role: UserRole.EMPLOYEE,
        deletedAt: null,
      },
      select: employeeSelect,
      orderBy: [{ fullName: 'asc' }, { id: 'asc' }],
    });
    return {
      company,
      canManage: actor.role === UserRole.OWNER,
      employees: employees.map(presentEmployee),
    };
  }

  private ownerScope(
    actor: TokenPayload,
    id: string,
  ): Prisma.UserWhereUniqueInput {
    if (actor.role !== UserRole.OWNER) {
      throw new ForbiddenException(
        'Apenas proprietários podem gerenciar funcionários',
      );
    }
    return {
      id,
      role: UserRole.EMPLOYEE,
      deletedAt: null,
      employer: {
        ownerId: actor.sub,
        deletedAt: null,
        owner: { deletedAt: null },
      },
    };
  }

  async update(actor: TokenPayload, id: string, dto: EmployeeDetailsDto) {
    const where = this.ownerScope(actor, id);
    // Check access before reporting an e-mail conflict for an inaccessible ID.
    if (!(await this.prisma.user.findUnique({ where, select: { id: true } }))) {
      throw new NotFoundException('Funcionário não encontrado');
    }
    try {
      const employee = await this.prisma.user.update({
        where,
        data: { fullName: dto.name, email: dto.email, jobTitle: dto.jobTitle },
        select: employeeSelect,
      });
      return presentEmployee(employee);
    } catch (error) {
      this.rethrowMutationError(error);
    }
  }

  async remove(actor: TokenPayload, id: string): Promise<void> {
    const where = this.ownerScope(actor, id);
    try {
      await this.prisma.user.update({
        where,
        data: { deletedAt: new Date() },
        select: { id: true },
      });
    } catch (error) {
      this.rethrowMutationError(error);
    }
  }

  private rethrowMutationError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002')
        throw new ConflictException('E-mail já cadastrado');
      if (error.code === 'P2025')
        throw new NotFoundException('Funcionário não encontrado');
    }
    throw error;
  }
}
