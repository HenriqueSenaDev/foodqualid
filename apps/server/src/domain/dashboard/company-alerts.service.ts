import { Injectable, NotFoundException } from "@nestjs/common";
import {
  Prisma,
  StockPortionStatus,
  TrainingStatus,
  UserRole,
} from "@prisma/client";
import { PrismaService } from "../../common/database/prisma.service";
import { TokenPayload } from "../../common/auth/jwt.service";
import { addDays, buildOverdueTrainingAlerts } from "./alerts";
import {
  fromDateOnly,
  todayInSaoPaulo,
  toDateOnly,
} from "../trainings/schedule";

@Injectable()
export class CompanyAlertsService {
  constructor(private readonly prisma: PrismaService) {}

  async execute(actor: TokenPayload, companyId?: string, now = new Date()) {
    const employee =
      actor.role === UserRole.EMPLOYEE
        ? await this.prisma.user.findFirst({
            where: { id: actor.sub, role: UserRole.EMPLOYEE, deletedAt: null },
            select: { companyId: true, fullName: true, jobTitle: true },
          })
        : null;
    if (actor.role === UserRole.EMPLOYEE && !employee?.companyId) {
      throw new NotFoundException("Empresa não encontrada");
    }
    if (employee && companyId && employee.companyId !== companyId) {
      throw new NotFoundException("Empresa não encontrada");
    }
    const today = todayInSaoPaulo(now);
    const limit = fromDateOnly(addDays(today, 5));
    const companies = await this.prisma.company.findMany({
      where: {
        deletedAt: null,
        archivedAt: null,
        ...(actor.role === UserRole.CONSULTANT
          ? { consultantId: actor.sub, ...(companyId ? { id: companyId } : {}) }
          : { id: employee!.companyId! }),
      },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        address: true,
        stockLots: {
          where: {
            availableQuantity: { gt: new Prisma.Decimal(0) },
            originalExpirationDate: { lte: limit },
            product: { deletedAt: null },
          },
          select: {
            originalExpirationDate: true,
            product: { select: { name: true } },
          },
        },
        stockPortions: {
          where: {
            availableQuantity: { gt: new Prisma.Decimal(0) },
            status: StockPortionStatus.AVAILABLE,
            lot: { originalExpirationDate: { lte: limit } },
            product: { deletedAt: null },
          },
          select: {
            lot: { select: { originalExpirationDate: true } },
            product: { select: { name: true } },
          },
        },
        trainings: {
          where: {
            deletedAt: null,
            status: TrainingStatus.SCHEDULED,
            scheduledDate: { lt: fromDateOnly(today) },
          },
          select: { id: true, title: true, scheduledDate: true, status: true },
        },
        monthlyReports: {
          where: { deletedAt: null },
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { id: true, name: true, createdAt: true },
        },
      },
    });
    if ((companyId || employee) && !companies.length) {
      throw new NotFoundException("Empresa não encontrada");
    }
    const results = companies.map((company) => {
      const items = [
        ...company.stockLots.map((lot) => ({
          name: lot.product.name,
          date: toDateOnly(lot.originalExpirationDate),
        })),
        ...company.stockPortions.map((portion) => ({
          name: portion.product.name,
          date: toDateOnly(portion.lot.originalExpirationDate),
        })),
      ];
      const expired = items.filter((item) => item.date < today);
      const expiring = items.filter((item) => item.date >= today);
      const products = expired.length
        ? [
            {
              type: "PRODUCTS" as const,
              severity: "danger" as const,
              expiredCount: expired.length,
              expiringCount: expiring.length,
              productNames: [...new Set(items.map((item) => item.name))],
              withinDays: 5,
            },
          ]
        : [];
      const trainings = buildOverdueTrainingAlerts(
        company.trainings.map((training) => ({
          ...training,
          scheduledDate: toDateOnly(training.scheduledDate),
        })),
        0,
        today,
      );
      const lastReport = company.monthlyReports[0];
      const lastMonth = lastReport
        ? todayInSaoPaulo(lastReport.createdAt).slice(0, 7)
        : null;
      const [year, month] = today.split("-").map(Number);
      const [lastYear, lastMonthNumber] = (lastMonth ?? "")
        .split("-")
        .map(Number);
      const missingMonths = lastMonth
        ? (year - lastYear) * 12 + month - lastMonthNumber - 1
        : 0;
      const reports =
        missingMonths >= 1
          ? [
              {
                type: "OVERDUE_MONTHLY_REPORT" as const,
                severity: "warning" as const,
                lastReportName: lastReport.name,
                lastReportMonth: lastMonth!,
                missingMonths,
              },
            ]
          : [];
      return {
        company: {
          id: company.id,
          name: company.name,
          address: company.address,
        },
        alerts: [...products, ...trainings, ...reports],
      };
    });
    return {
      companies: results,
      totalAlerts: results.reduce(
        (total, item) => total + item.alerts.length,
        0,
      ),
      employee,
    };
  }
}
