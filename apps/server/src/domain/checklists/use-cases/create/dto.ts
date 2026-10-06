import { ChecklistAnswerType } from '@prisma/client';
import { plainToInstance, Transform, Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class ChecklistAnswerDto {
  @IsUUID('all', { message: 'Item inválido' })
  itemId: string;

  @IsEnum(ChecklistAnswerType, { message: 'Resposta inválida' })
  type: ChecklistAnswerType;

  @IsString()
  @IsOptional()
  @MaxLength(255, { message: 'A observação não pode exceder 255 caracteres' })
  notes?: string;

  @IsInt({ message: 'Foto inválida' })
  @Min(0, { message: 'Foto inválida' })
  @Max(99, { message: 'Foto inválida' })
  @IsOptional()
  photoIndex?: number;
}

function parseAnswers(value: unknown): unknown {
  if (typeof value !== 'string') {
    return value;
  }

  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? plainToInstance(ChecklistAnswerDto, parsed) : parsed;
  } catch {
    return undefined;
  }
}

export class CreateChecklistDto {
  @Transform(({ value }) => parseAnswers(value))
  @IsArray({ message: 'Responda os itens do checklist' })
  @ArrayNotEmpty({ message: 'Responda os itens do checklist' })
  @ValidateNested({ each: true })
  @Type(() => ChecklistAnswerDto)
  answers: ChecklistAnswerDto[];
}
