import { ChecklistAnswerType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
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
}

export class CreateChecklistDto {
  @IsArray()
  @ArrayNotEmpty({ message: 'Responda os itens do checklist' })
  @ValidateNested({ each: true })
  @Type(() => ChecklistAnswerDto)
  answers: ChecklistAnswerDto[];
}
