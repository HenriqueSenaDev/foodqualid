import { BadRequestException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { StorageService } from '../../shared/storage/storage.service';

export const TRAINING_MATERIAL_MAX_SIZE = 100 * 1024 * 1024;

const PDF_MIMETYPE = 'application/pdf';
const PDF_SIGNATURE = Buffer.from('%PDF-', 'ascii');

export function isPdfFile(file: Express.Multer.File): boolean {
  return (
    file.mimetype === PDF_MIMETYPE &&
    /\.pdf$/i.test(file.originalname ?? '') &&
    file.buffer.length >= PDF_SIGNATURE.length &&
    file.buffer.subarray(0, PDF_SIGNATURE.length).equals(PDF_SIGNATURE)
  );
}

export function ensurePdfMaterial(file: Express.Multer.File): void {
  if (!isPdfFile(file)) {
    throw new BadRequestException('O material deve ser um arquivo PDF');
  }

  if (file.size > TRAINING_MATERIAL_MAX_SIZE) {
    throw new BadRequestException('O material não pode exceder 100 MB');
  }
}

export async function uploadMaterial(
  storage: StorageService,
  companyId: string,
  file: Express.Multer.File,
): Promise<string> {
  const key = `trainings/${companyId}/${randomUUID()}.pdf`;

  await storage.uploadFile({
    key,
    body: file.buffer,
    contentType: PDF_MIMETYPE,
  });

  return key;
}
