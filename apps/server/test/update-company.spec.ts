import 'reflect-metadata';
import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../src/common/database/prisma.service';
import { UpdateCompanyController } from '../src/domain/companies/use-cases/update/controller';
import { UpdateCompanyUseCase } from '../src/domain/companies/use-cases/update/use-case';

const consultantId = 'consultant-id';
const companyId = 'company-id';
const ownerId = 'owner-id';

const validDto = {
  name: 'Empresa Atualizada',
  cnpj: '12345678000195',
  address: 'Rua Nova, 123',
  ownerName: 'Novo Dono',
  ownerEmail: 'novo@empresa.com',
};

const request = (role: UserRole) =>
  ({ user: { sub: consultantId, role } }) as never;

describe('atualizar empresa', () => {
  it('atualiza empresa e proprietário com sucesso', async () => {
    const prisma: any = {
      company: {
        findFirst: jest
          .fn()
          .mockResolvedValueOnce({ id: companyId, ownerId, archivedAt: null }) // existing company
          .mockResolvedValueOnce(null), // no cnpj conflict
        update: jest.fn().mockResolvedValue({
          id: companyId,
          name: validDto.name,
          cnpj: validDto.cnpj,
          address: validDto.address,
        }),
      },
      user: {
        findFirst: jest.fn().mockResolvedValue(null), // no email conflict
        update: jest.fn().mockResolvedValue({
          id: ownerId,
          fullName: validDto.ownerName,
          email: validDto.ownerEmail,
        }),
      },
    };
    prisma.$transaction = jest.fn((cb: any) => cb(prisma));

    const useCase = new UpdateCompanyUseCase(prisma as unknown as PrismaService);
    const result = await useCase.execute(companyId, validDto, consultantId);

    expect(result).toEqual({
      id: companyId,
      name: validDto.name,
      cnpj: validDto.cnpj,
      address: validDto.address,
      archivedAt: null,
      ownerName: validDto.ownerName,
      ownerEmail: validDto.ownerEmail,
    });
    expect(prisma.company.update).toHaveBeenCalledWith({
      where: { id: companyId },
      data: {
        name: validDto.name,
        cnpj: validDto.cnpj,
        address: validDto.address,
      },
    });
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: ownerId },
      data: {
        fullName: validDto.ownerName,
        email: validDto.ownerEmail,
      },
    });
  });

  it('responde 404 quando a empresa não pertence ao consultor ou não existe', async () => {
    const prisma = {
      company: {
        findFirst: jest.fn().mockResolvedValue(null),
      },
    };

    const useCase = new UpdateCompanyUseCase(prisma as unknown as PrismaService);
    await expect(
      useCase.execute(companyId, validDto, consultantId),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('responde 409 quando CNPJ já pertence a outra empresa', async () => {
    const prisma = {
      company: {
        findFirst: jest
          .fn()
          .mockResolvedValueOnce({ id: companyId, ownerId, archivedAt: null })
          .mockResolvedValueOnce({ id: 'other-company' }),
      },
    };

    const useCase = new UpdateCompanyUseCase(prisma as unknown as PrismaService);
    await expect(
      useCase.execute(companyId, validDto, consultantId),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('responde 409 quando e-mail já pertence a outro usuário', async () => {
    const prisma = {
      company: {
        findFirst: jest
          .fn()
          .mockResolvedValueOnce({ id: companyId, ownerId, archivedAt: null })
          .mockResolvedValueOnce(null),
      },
      user: {
        findFirst: jest.fn().mockResolvedValue({ id: 'other-user' }),
      },
    };

    const useCase = new UpdateCompanyUseCase(prisma as unknown as PrismaService);
    await expect(
      useCase.execute(companyId, validDto, consultantId),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('responde 403 para quem não é consultor', async () => {
    const prisma = {};
    const useCase = new UpdateCompanyUseCase(prisma as unknown as PrismaService);
    const controller = new UpdateCompanyController(useCase);

    for (const role of [UserRole.OWNER, UserRole.EMPLOYEE]) {
      await expect(
        controller.handle(companyId, validDto, request(role)),
      ).rejects.toBeInstanceOf(ForbiddenException);
    }
  });
});
