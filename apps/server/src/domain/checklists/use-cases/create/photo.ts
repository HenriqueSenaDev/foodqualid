import { BadRequestException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

export const CHECKLIST_PHOTO_MAX_SIZE = 10 * 1024 * 1024;
export const CHECKLIST_PHOTO_MAX_COUNT = 100;

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export function photoExtension(mimetype: string): string | null {
  return EXTENSIONS[mimetype] ?? null;
}

export function checklistPhotoKey(companyId: string, mimetype: string): string {
  return `checklists/${companyId}/${randomUUID()}.${photoExtension(mimetype)}`;
}

/**
 * Cada foto enviada precisa estar ligada a exatamente uma resposta (photoIndex)
 * e ser de fato uma imagem JPEG, PNG ou WebP. Usado no cadastro e na edição.
 */
export function assertValidChecklistPhotos(
  answers: { photoIndex?: number }[],
  photos: Express.Multer.File[],
): void {
  const referenced = answers
    .map((answer) => answer.photoIndex)
    .filter((index): index is number => index !== undefined);

  const hasInvalidIndex = referenced.some((index) => index >= photos.length);
  const hasSharedPhoto = new Set(referenced).size !== referenced.length;
  const hasUnusedPhoto = referenced.length !== photos.length;

  if (hasInvalidIndex || hasSharedPhoto || hasUnusedPhoto) {
    throw new BadRequestException('Foto sem item correspondente');
  }

  const hasInvalidPhoto = photos.some(
    (photo) =>
      !photoExtension(photo.mimetype) ||
      !matchesImageSignature(photo.buffer, photo.mimetype),
  );

  if (hasInvalidPhoto) {
    throw new BadRequestException(
      'A foto deve ser uma imagem JPEG, PNG ou WebP',
    );
  }
}

export function matchesImageSignature(buffer: Buffer, mimetype: string): boolean {
  switch (mimetype) {
    case 'image/jpeg':
      return buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case 'image/png':
      return (
        buffer.length > 8 &&
        buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
      );
    case 'image/webp':
      return (
        buffer.length > 12 &&
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    default:
      return false;
  }
}
