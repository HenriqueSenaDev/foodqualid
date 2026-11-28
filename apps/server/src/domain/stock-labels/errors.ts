import { ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';

export function rethrowDuplicatedStockLabel(error: unknown): never {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  ) {
    throw new ConflictException('A etiqueta desta operação já foi gerada');
  }
  throw error;
}
