import { ChecklistAnswerType } from '@prisma/client';
import { plainToInstance, Transform, Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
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

/**
 * Alteração de uma resposta já registrada no checklist.
 *
 * Somente os campos enviados mudam: `type` ausente mantém a resposta,
 * `notes` ausente mantém a observação (`null` ou texto vazio a remove),
 * `photoIndex` substitui a foto e `removePhoto` apenas a remove.
 */
export class UpdateChecklistAnswerDto {
  @IsUUID('all', { message: 'Item inválido' })
  itemId: string;

  @IsEnum(ChecklistAnswerType, { message: 'Resposta inválida' })
  @IsOptional()
  type?: ChecklistAnswerType;

  @IsString({ message: 'Observação inválida' })
  @IsOptional()
  @MaxLength(255, { message: 'A observação não pode exceder 255 caracteres' })
  notes?: string | null;

  @IsInt({ message: 'Foto inválida' })
  @Min(0, { message: 'Foto inválida' })
  @Max(99, { message: 'Foto inválida' })
  @IsOptional()
  photoIndex?: number;

  @IsBoolean({ message: 'Remoção de foto inválida' })
  @IsOptional()
  removePhoto?: boolean;
}

function parseAnswers(value: unknown): unknown {
  if (typeof value !== 'string') {
    return value;
  }

  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed)
      ? plainToInstance(UpdateChecklistAnswerDto, parsed)
      : parsed;
  } catch {
    return undefined;
  }
}

export class UpdateChecklistDto {
  @Transform(({ value }) => parseAnswers(value))
  @IsArray({ message: 'Informe as respostas alteradas' })
  @ArrayNotEmpty({ message: 'Informe as respostas alteradas' })
  @ValidateNested({ each: true })
  @Type(() => UpdateChecklistAnswerDto)
  answers: UpdateChecklistAnswerDto[];
}
