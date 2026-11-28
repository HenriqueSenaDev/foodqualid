import 'reflect-metadata';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Prisma, TrainingStatus, UserRole } from '@prisma/client';
import { RolesGuard } from '../src/common/auth/roles.guard';
import { PrismaService } from '../src/common/database/prisma.service';
import { StorageService } from '../src/shared/storage/storage.service';
import {
  buildMonthlyReportAlert,
  buildOverdueTrainingAlerts,
  buildStockAlerts,
} from '../src/domain/dashboard/alerts';
import { GetOwnerDashboardController } from '../src/domain/dashboard/use-cases/owner/controller';
import { GetOwnerDashboardUseCase } from '../src/domain/dashboard/use-cases/owner/use-case';

const companyId = '5f0f3b1e-0000-4000-8000-000000000001';
const ownerId = 'owner-id';
// 27/11/2026 15h em São Paulo
const now = new Date('2026-11-27T18:00:00.000Z');
const day = (value: string) => new Date(`${value}T00:00:00.000Z`);

describe('regras de alerta da empresa', () => {
  it('separa produtos vencidos e próximos do vencimento (até 7 dias)', () => {
    const alerts = buildStockAlerts(
      [
        { productName: 'Iogurte', expirationDate: '2026-11-30' },
        { productName: 'Peito de frango', expirationDate: '2026-11-27' },
        { productName: 'Leite', expirationDate: '2026-11-26' },
        { productName: 'Iogurte', expirationDate: '2026-12-04' },
        { productName: 'Queijo', expirationDate: '2026-12-05' },
      ],
      '2026-11-27',
    );

    expect(alerts).toEqual([
      { type: 'EXPIRED_PRODUCTS', severity: 'danger', itemsCount: 1, productNames: ['Leite'] },
      {
        type: 'EXPIRING_PRODUCTS',
        severity: 'danger',
        itemsCount: 3,
        productNames: ['Peito de frango', 'Iogurte'],
        withinDays: 7,
      },
    ]);
  });

  it('não gera alerta de estoque sem itens na faixa', () => {
    expect(
      buildStockAlerts([{ productName: 'Arroz', expirationDate: '2027-01-10' }], '2026-11-27'),
    ).toEqual([]);
  });

  it('usa a mesma regra de "Atrasado" da tela de treinamentos', () => {
    const alerts = buildOverdueTrainingAlerts(
      [
        { id: 't-hoje', title: 'Hoje', status: TrainingStatus.SCHEDULED, scheduledDate: '2026-11-27' },
        { id: 't-2', title: 'Boas práticas', status: TrainingStatus.SCHEDULED, scheduledDate: '2026-11-20' },
        { id: 't-feito', title: 'Concluído', status: TrainingStatus.COMPLETED, scheduledDate: '2026-11-01' },
        { id: 't-1', title: 'Higiene', status: TrainingStatus.SCHEDULED, scheduledDate: '2026-11-10' },
      ],
      4,
      '2026-11-27',
    );

    expect(alerts.map((alert) => alert.trainingId)).toEqual(['t-1', 't-2']);
    expect(alerts[0]).toMatchObject({ title: 'Higiene', participantsCount: 4, severity: 'warning' });
  });

  it('avisa relatório mensal enviado nos últimos 30 dias', () => {
    const recente = { id: 'r1', name: 'Novembro 2026', createdAt: new Date('2026-11-05T12:00:00Z') };
    const antigo = { id: 'r0', name: 'Setembro 2026', createdAt: new Date('2026-10-01T12:00:00Z') };

    expect(buildMonthlyReportAlert(recente, 'https://signed/r1', now)).toMatchObject({
      type: 'MONTHLY_REPORT_AVAILABLE',
      reportId: 'r1',
      name: 'Novembro 2026',
      downloadUrl: 'https://signed/r1',
    });
    expect(buildMonthlyReportAlert(antigo, '', now)).toBeNull();
    expect(buildMonthlyReportAlert(null, '', now)).toBeNull();
  });
});

function setup(company: object | null = { id: companyId, name: 'Cozinha Central', address: 'Quixadá' }) {
  const prisma = {
    company: { findFirst: jest.fn().mockResolvedValue(company) },
    stockLot: {
      findMany: jest.fn().mockResolvedValue([
        { originalExpirationDate: day('2026-11-29'), product: { name: 'Peito de frango' } },
      ]),
    },
    stockPortion: {
      findMany: jest.fn().mockResolvedValue([
        { product: { name: 'Iogurte' }, lot: { originalExpirationDate: day('2026-11-28') } },
      ]),
    },
    training: {
      findMany: jest.fn().mockResolvedValue([
        { id: 'training-1', title: 'Boas práticas', status: TrainingStatus.SCHEDULED, scheduledDate: day('2026-11-20') },
      ]),
    },
    user: { count: jest.fn().mockResolvedValue(4) },
    checklist: {
      findFirst: jest.fn().mockResolvedValue({ createdAt: new Date('2026-08-28T13:00:00Z') }),
    },
    monthlyReport: {
      findFirst: jest.fn().mockResolvedValue({
        id: 'report-1',
        name: 'Agosto 2026',
        createdAt: new Date('2026-11-10T12:00:00Z'),
        storageFile: { externalId: 'reports/agosto.pdf' },
      }),
    },
  };
  const storage = {
    generatePresignedDownloadUrl: jest.fn().mockResolvedValue({ downloadUrl: 'https://signed/agosto' }),
  };
  const useCase = new GetOwnerDashboardUseCase(
    prisma as unknown as PrismaService,
    storage as unknown as StorageService,
  );
  return { prisma, storage, useCase };
}

describe('dashboard do proprietário', () => {
  it('consolida empresa, última visita e alertas na ordem de gravidade', async () => {
    const { useCase } = setup();

    const result = await useCase.execute(companyId, ownerId, now);

    expect(result.company).toEqual({
      id: companyId,
      name: 'Cozinha Central',
      address: 'Quixadá',
      lastVisitAt: new Date('2026-08-28T13:00:00Z'),
    });
    expect(result.alerts).toEqual([
      {
        type: 'EXPIRING_PRODUCTS',
        severity: 'danger',
        itemsCount: 2,
        productNames: ['Iogurte', 'Peito de frango'],
        withinDays: 7,
      },
      {
        type: 'OVERDUE_TRAINING',
        severity: 'warning',
        trainingId: 'training-1',
        title: 'Boas práticas',
        scheduledDate: '2026-11-20',
        participantsCount: 4,
      },
      {
        type: 'MONTHLY_REPORT_AVAILABLE',
        severity: 'info',
        reportId: 'report-1',
        name: 'Agosto 2026',
        createdAt: new Date('2026-11-10T12:00:00Z'),
        downloadUrl: 'https://signed/agosto',
      },
    ]);
  });

  it('só atende o proprietário da empresa e filtra todos os dados por ela', async () => {
    const { prisma, useCase } = setup();

    await useCase.execute(companyId, ownerId, now);

    expect(prisma.company.findFirst).toHaveBeenCalledWith({
      where: { id: companyId, ownerId, deletedAt: null, owner: { deletedAt: null } },
      select: { id: true, name: true, address: true },
    });
    for (const call of [
      prisma.stockLot.findMany,
      prisma.stockPortion.findMany,
      prisma.training.findMany,
      prisma.user.count,
      prisma.checklist.findFirst,
      prisma.monthlyReport.findFirst,
    ]) {
      expect(call.mock.calls[0][0].where.companyId).toBe(companyId);
    }
    expect(prisma.stockLot.findMany.mock.calls[0][0].where.availableQuantity).toEqual({
      gt: new Prisma.Decimal(0),
    });
  });

  it('responde 404 para empresa de outro proprietário sem consultar os dados', async () => {
    const { prisma, useCase } = setup(null);

    await expect(useCase.execute(companyId, 'outro-dono', now)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.stockLot.findMany).not.toHaveBeenCalled();
    expect(prisma.monthlyReport.findFirst).not.toHaveBeenCalled();
  });

  it('mantém o alerta do relatório quando a URL do arquivo falha', async () => {
    const { storage, useCase } = setup();
    storage.generatePresignedDownloadUrl.mockRejectedValue(new Error('storage fora'));

    const result = await useCase.execute(companyId, ownerId, now);

    expect(result.alerts.at(-1)).toMatchObject({ type: 'MONTHLY_REPORT_AVAILABLE', downloadUrl: '' });
  });

  it('libera a rota apenas para o perfil Proprietário', () => {
    const guard = new RolesGuard(new Reflector());
    const { useCase } = setup();
    const controller = new GetOwnerDashboardController(useCase);
    const context = (role: UserRole) =>
      ({
        getHandler: () => controller.handle,
        getClass: () => GetOwnerDashboardController,
        switchToHttp: () => ({ getRequest: () => ({ user: { sub: 'user', role } }) }),
      }) as never;

    expect(guard.canActivate(context(UserRole.OWNER))).toBe(true);
    for (const role of [UserRole.CONSULTANT, UserRole.EMPLOYEE]) {
      expect(() => guard.canActivate(context(role))).toThrow(ForbiddenException);
    }
  });
});
