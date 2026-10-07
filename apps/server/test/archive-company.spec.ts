import 'reflect-metadata';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../src/common/database/prisma.service';
import { ArchiveCompanyController } from '../src/domain/companies/use-cases/archive/controller';
import { ArchiveCompanyUseCase } from '../src/domain/companies/use-cases/archive/use-case';
import { ListCompaniesController } from '../src/domain/companies/use-cases/list/controller';
import { ListCompaniesUseCase } from '../src/domain/companies/use-cases/list/use-case';
import { UnarchiveCompanyController } from '../src/domain/companies/use-cases/unarchive/controller';
import { UnarchiveCompanyUseCase } from '../src/domain/companies/use-cases/unarchive/use-case';

const consultantId = 'consultant-id';
const companyId = 'company-id';

function setup(company: { id: string; archivedAt: Date | null } | null) {
  const prisma = {
    company: {
      findFirst: jest.fn().mockResolvedValue(company),
      findMany: jest.fn().mockResolvedValue([]),
      update: jest.fn().mockResolvedValue(undefined),
    },
  };
  return { prisma, db: prisma as unknown as PrismaService };
}

const request = (role: UserRole) =>
  ({ user: { sub: consultantId, role } }) as never;

describe('arquivar e reativar empresa', () => {
  it('arquiva preenchendo archivedAt na empresa do consultor', async () => {
    const { prisma, db } = setup({ id: companyId, archivedAt: null });

    await new ArchiveCompanyUseCase(db).execute(companyId, consultantId);

    expect(prisma.company.findFirst).toHaveBeenCalledWith({
      where: { id: companyId, consultantId, deletedAt: null },
      select: { id: true, archivedAt: true },
    });
    expect(prisma.company.update).toHaveBeenCalledWith({
      where: { id: companyId },
      data: { archivedAt: expect.any(Date) },
    });
  });

  it('reativa limpando archivedAt', async () => {
    const { prisma, db } = setup({ id: companyId, archivedAt: new Date() });

    await new UnarchiveCompanyUseCase(db).execute(companyId, consultantId);

    expect(prisma.company.update).toHaveBeenCalledWith({
      where: { id: companyId },
      data: { archivedAt: null },
    });
  });

  it('responde 404 quando a empresa não é do consultor', async () => {
    const { prisma, db } = setup(null);

    await expect(
      new ArchiveCompanyUseCase(db).execute(companyId, consultantId),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      new UnarchiveCompanyUseCase(db).execute(companyId, consultantId),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.company.update).not.toHaveBeenCalled();
  });

  it('responde 403 para quem não é consultor', async () => {
    const { db } = setup(null);
    const archive = new ArchiveCompanyController(new ArchiveCompanyUseCase(db));
    const unarchive = new UnarchiveCompanyController(
      new UnarchiveCompanyUseCase(db),
    );

    for (const role of [UserRole.OWNER, UserRole.EMPLOYEE]) {
      await expect(archive.handle(companyId, request(role))).rejects.toBeInstanceOf(
        ForbiddenException,
      );
      await expect(
        unarchive.handle(companyId, request(role)),
      ).rejects.toBeInstanceOf(ForbiddenException);
    }
  });

  it('lista só as ativas por padrão e só as arquivadas com archived=true', async () => {
    const { prisma, db } = setup(null);
    const controller = new ListCompaniesController(new ListCompaniesUseCase(db));

    await controller.handle(request(UserRole.CONSULTANT));
    await controller.handle(request(UserRole.CONSULTANT), 'true');

    const [active, archived] = prisma.company.findMany.mock.calls.map(
      ([args]) => args.where,
    );
    expect(active).toEqual({ consultantId, deletedAt: null, archivedAt: null });
    expect(archived).toEqual({
      consultantId,
      deletedAt: null,
      archivedAt: { not: null },
    });
  });
});
