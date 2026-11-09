import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma, TrainingStatus, UserRole } from "@prisma/client";
import { TokenPayload } from "../../../../common/auth/jwt.service";
import { PrismaService } from "../../../../common/database/prisma.service";
import { StorageService } from "../../../../shared/storage/storage.service";
import { requireTrainingCompany } from "../../access";
import {
  getDisplayStatus,
  toDateOnly,
  TrainingDisplayStatus,
} from "../../schedule";

export interface TrainingParticipantDetails {
  employeeId: string;
  name: string;
  jobTitle: string | null;
  comment: string | null;
}

export interface TrainingMaterial {
  id: string;
  size: number;
  mimetype: string;
  downloadUrl: string;
}

export interface TrainingDetails {
  id: string;
  title: string;
  scheduledDate: string;
  realizedDate: string | null;
  status: TrainingStatus;
  displayStatus: TrainingDisplayStatus;
  companyId: string;
  companyName: string;
  material: TrainingMaterial | null;
  participants: TrainingParticipantDetails[];
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class GetTrainingUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async execute(
    companyId: string,
    trainingId: string,
    actor: TokenPayload,
  ): Promise<TrainingDetails> {
    const company = await requireTrainingCompany(this.prisma, companyId, actor);

    const isEmployee = actor.role === UserRole.EMPLOYEE;
    const isConsultant = actor.role === UserRole.CONSULTANT;

    const employeeFilter: Prisma.TrainingWhereInput = isEmployee
      ? {
          OR: [
            { status: TrainingStatus.SCHEDULED },
            { participants: { some: { employeeId: actor.sub } } },
          ],
        }
      : {};

    const training = await this.prisma.training.findFirst({
      where: {
        id: trainingId,
        companyId,
        deletedAt: null,
        company: { deletedAt: null },
        ...employeeFilter,
      },
      include: {
        company: { select: { name: true } },
        storageFile: true,
        participants: isConsultant
          ? { select: { employeeId: true, comment: true } }
          : {
              where: isEmployee ? { employeeId: actor.sub } : undefined,
              select: {
                employeeId: true,
                comment: true,
                employee: {
                  select: {
                    id: true,
                    fullName: true,
                    jobTitle: true,
                  },
                },
              },
              orderBy: { employee: { fullName: "asc" } },
            },
      },
    });

    if (!training) {
      throw new NotFoundException("Treinamento não encontrado");
    }

    const scheduledDate = toDateOnly(training.scheduledDate);
    const isCompleted = training.status === TrainingStatus.COMPLETED;

    let participants: TrainingParticipantDetails[];

    if (isConsultant) {
      const employees = await this.prisma.user.findMany({
        where: { companyId, role: UserRole.EMPLOYEE, deletedAt: null },
        select: { id: true, fullName: true, jobTitle: true },
        orderBy: [{ fullName: "asc" }, { id: "asc" }],
      });

      const comments = new Map(
        training.participants.map((participant) => [
          participant.employeeId,
          participant.comment,
        ]),
      );

      participants = employees.map((employee) => ({
        employeeId: employee.id,
        name: employee.fullName,
        jobTitle: employee.jobTitle,
        comment: isCompleted ? (comments.get(employee.id) ?? null) : null,
      }));
    } else if (!isCompleted) {
      // Treinamentos ainda não realizados não exibem feedbacks para Proprietário ou Funcionário
      participants = [];
    } else {
      // Para treinamentos realizados:
      // Se Funcionário: training.participants já foi filtrado no banco apenas para o funcionário autenticado
      // Se Proprietário: training.participants contém todos os participantes do treinamento com seus comentários
      participants = (
        training.participants as Array<{
          employeeId: string;
          comment: string;
          employee: { id: string; fullName: string; jobTitle: string | null };
        }>
      ).map((p) => ({
        employeeId: p.employeeId,
        name: p.employee.fullName,
        jobTitle: p.employee.jobTitle,
        comment: p.comment,
      }));
    }

    return {
      id: training.id,
      title: training.title,
      scheduledDate,
      realizedDate: training.realizedDate
        ? toDateOnly(training.realizedDate)
        : null,
      status: training.status,
      displayStatus: getDisplayStatus(training.status, scheduledDate),
      companyId: training.companyId,
      companyName: company.name,
      material: await this.presentMaterial(training.storageFile),
      participants,
      createdAt: training.createdAt,
      updatedAt: training.updatedAt,
    };
  }

  private async presentMaterial(
    file: {
      id: string;
      externalId: string;
      size: number;
      mimetype: string;
      deletedAt: Date | null;
    } | null,
  ): Promise<TrainingMaterial | null> {
    if (!file || file.deletedAt) {
      return null;
    }

    let downloadUrl = "";

    try {
      ({ downloadUrl } = await this.storage.generatePresignedDownloadUrl({
        key: file.externalId,
      }));
    } catch {
      downloadUrl = "";
    }

    return {
      id: file.id,
      size: file.size,
      mimetype: file.mimetype,
      downloadUrl,
    };
  }
}
