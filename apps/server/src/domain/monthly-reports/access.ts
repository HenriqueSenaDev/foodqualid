import {
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { TokenPayload } from '../../common/auth/jwt.service';
import { PrismaService } from '../../common/database/prisma.service';

export interface MonthlyReportCompany {
  id: string;
  name: string;
}

/**
 * Valida o acesso de leitura aos relatórios mensais de uma empresa.
 *
 * - Consultora: mantém a validação pelo vínculo de consultoria (`consultantId`).
 * - Proprietário: somente quando `company.ownerId` é o usuário autenticado.
 * - Demais perfis: sem acesso.
 */
export async function requireMonthlyReportReadAccess(
  prisma: PrismaService,
  companyId: string,
  actor: TokenPayload | undefined,
): Promise<MonthlyReportCompany> {
  if (!actor?.sub) {
    throw new UnauthorizedException('Usuário não autenticado');
  }

  if (actor.role === UserRole.CONSULTANT) {
    const company = await prisma.company.findFirst({
      where: { id: companyId, consultantId: actor.sub, deletedAt: null },
      select: { id: true, name: true },
    });

    if (!company) {
      throw new NotFoundException('Empresa não encontrada');
    }

    return company;
  }

  if (actor.role === UserRole.OWNER) {
    const company = await prisma.company.findFirst({
      where: { id: companyId, deletedAt: null },
      select: { id: true, name: true, ownerId: true },
    });

    if (!company) {
      throw new NotFoundException('Empresa não encontrada');
    }

    if (company.ownerId !== actor.sub) {
      throw new ForbiddenException(
        'Você não tem permissão para visualizar os relatórios desta empresa',
      );
    }

    return { id: company.id, name: company.name };
  }

  throw new ForbiddenException('Acesso aos relatórios mensais não permitido');
}