import { MonthlyReportStatus, Prisma } from '@prisma/client';
import { StorageService } from '../../shared/storage/storage.service';

export interface MonthlyReportFile {
  id: string;
  size: number;
  mimetype: string;
  /** URL assinada para abrir o PDF, ou `null` quando o arquivo não está disponível. */
  downloadUrl: string | null;
}

export interface MonthlyReportView {
  id: string;
  name: string;
  status: MonthlyReportStatus;
  /** Data de envio do relatório. */
  createdAt: Date;
  /** `null` quando o arquivo armazenado foi excluído. */
  file: MonthlyReportFile | null;
}

export const MONTHLY_REPORT_SELECT = {
  id: true,
  name: true,
  status: true,
  createdAt: true,
  storageFile: {
    select: {
      id: true,
      externalId: true,
      size: true,
      mimetype: true,
      deletedAt: true,
    },
  },
} satisfies Prisma.MonthlyReportSelect;

export type MonthlyReportRecord = Prisma.MonthlyReportGetPayload<{
  select: typeof MONTHLY_REPORT_SELECT;
}>;

export async function presentMonthlyReport(
  storage: StorageService,
  report: MonthlyReportRecord,
): Promise<MonthlyReportView> {
  return {
    id: report.id,
    name: report.name,
    status: report.status,
    createdAt: report.createdAt,
    file: await presentFile(storage, report.storageFile),
  };
}

async function presentFile(
  storage: StorageService,
  file: MonthlyReportRecord['storageFile'] | null | undefined,
): Promise<MonthlyReportFile | null> {
  if (!file || file.deletedAt) {
    return null;
  }

  return {
    id: file.id,
    size: file.size,
    mimetype: file.mimetype,
    downloadUrl: await resolveDownloadUrl(storage, file.externalId),
  };
}

async function resolveDownloadUrl(
  storage: StorageService,
  key: string,
): Promise<string | null> {
  // Só descarta a URL quando o storage confirma que o objeto não existe;
  // falhas na verificação mantêm o comportamento anterior (tentar assinar).
  if ((await checkFileExists(storage, key)) === false) {
    return null;
  }

  try {
    const { downloadUrl } = await storage.generatePresignedDownloadUrl({ key });
    return downloadUrl || null;
  } catch {
    return null;
  }
}

async function checkFileExists(
  storage: StorageService,
  key: string,
): Promise<boolean | undefined> {
  try {
    return await storage.fileExists(key);
  } catch {
    return undefined;
  }
}