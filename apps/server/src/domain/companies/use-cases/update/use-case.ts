import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../../common/database/prisma.service';
import { UpdateCompanyDto } from './dto';

export interface UpdateCompanyResponse {
  id: string;
  name: string;
  cnpj: string;
  address: string | null;
  archivedAt: Date | null;
  ownerName: string;
  ownerEmail: string;
}

@Injectable()
export class UpdateCompanyUseCase {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    companyId: string,
    dto: UpdateCompanyDto,
    consultantId: string,
  ): Promise<UpdateCompanyResponse> {
    const company = await this.prisma.company.findFirst({
      where: { id: companyId, consultantId, deletedAt: null },
      select: { id: true, ownerId: true, archivedAt: true },
    });

    if (!company) {
      throw new NotFoundException('Empresa não encontrada');
    }

    const cnpjConflict = await this.prisma.company.findFirst({
      where: {
        cnpj: dto.cnpj,
        id: { not: companyId },
      },
    });
    if (cnpjConflict) {
      throw new ConflictException('CNPJ já cadastrado');
    }

    const emailConflict = await this.prisma.user.findFirst({
      where: {
        email: dto.ownerEmail,
        id: { not: company.ownerId },
      },
    });
    if (emailConflict) {
      throw new ConflictException('E-mail já cadastrado');
    }

    try {
      const updated = await this.prisma.$transaction(async (tx) => {
        const updatedUser = await tx.user.update({
          where: { id: company.ownerId },
          data: {
            fullName: dto.ownerName,
            email: dto.ownerEmail,
          },
        });

        const updatedCompany = await tx.company.update({
          where: { id: company.id },
          data: {
            name: dto.name,
            cnpj: dto.cnpj,
            address: dto.address ?? null,
          },
        });

        return {
          id: updatedCompany.id,
          name: updatedCompany.name,
          cnpj: updatedCompany.cnpj,
          address: updatedCompany.address,
          archivedAt: company.archivedAt,
          ownerName: updatedUser.fullName,
          ownerEmail: updatedUser.email,
        };
      });

      return updated;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const target = Array.isArray(error.meta?.target)
          ? error.meta.target.join(' ')
          : String(error.meta?.target ?? '');
        if (target.includes('cnpj')) {
          throw new ConflictException('CNPJ já cadastrado');
        }
        if (target.includes('email')) {
          throw new ConflictException('E-mail já cadastrado');
        }
        throw new ConflictException('Dados já cadastrados');
      }
      throw error;
    }
  }
}
