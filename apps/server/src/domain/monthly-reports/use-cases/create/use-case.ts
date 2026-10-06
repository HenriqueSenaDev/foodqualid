import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MonthlyReportStatus } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../../../common/database/prisma.service';
import { StorageService } from '../../../../shared/storage/storage.service';
import { CreateMonthlyReportDto } from './dto';

export interface CreateMonthlyReportResponse {
  id: string;
  name: string;
  status: MonthlyReportStatus;
  companyId: string;
  createdAt: Date;
  file: {
    id: string;
    mimetype: string;
    size: number;
    downloadUrl: string;
  };
}

@Injectable()
export class CreateMonthlyReportUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async execute(
    companyId: string,
    consultantId: string,
    dto: CreateMonthlyReportDto,
    file?: Express.Multer.File,
  ): Promise<CreateMonthlyReportResponse> {
    if (!file) {
      throw new BadRequestException('O arquivo do relatório é obrigatório');
    }

    if (file.mimetype !== 'application/pdf') {
      throw new BadRequestException('O arquivo deve ser um documento PDF');
    }

    const company = await this.prisma.company.findFirst({
      where: {
        id: companyId,
        consultantId,
        deletedAt: null,
      },
    });

    if (!company) {
      throw new NotFoundException('Empresa não encontrada');
    }

    const fileId = randomUUID();
    const externalId = `reports/${companyId}/${fileId}.pdf`;

    await this.storage.uploadFile({
      key: externalId,
      body: file.buffer,
      contentType: file.mimetype,
    });

    const { report, storageFile } = await this.prisma.$transaction(
      async (tx) => {
        const fileRecord = await tx.storageFile.create({
          data: {
            externalId,
            mimetype: file.mimetype,
            size: file.size,
          },
        });

        const reportRecord = await tx.monthlyReport.create({
          data: {
            name: dto.name.trim(),
            status: dto.status,
            companyId,
            storageFileId: fileRecord.id,
          },
        });

        return { report: reportRecord, storageFile: fileRecord };
      },
    );

    const { downloadUrl } = await this.storage.generatePresignedDownloadUrl({
      key: externalId,
    });

    return {
      id: report.id,
      name: report.name,
      status: report.status,
      companyId: report.companyId,
      createdAt: report.createdAt,
      file: {
        id: storageFile.id,
        mimetype: storageFile.mimetype,
        size: storageFile.size,
        downloadUrl,
      },
    };
  }
}
