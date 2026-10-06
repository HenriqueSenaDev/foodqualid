import { Type } from 'class-transformer';
import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class ChecklistCategoryItemDto {
  @IsString()
  @IsNotEmpty({ message: 'O enunciado do item é obrigatório' })
  @MaxLength(150, { message: 'O item não pode exceder 150 caracteres' })
  statement: string;
}

export class CreateChecklistCategoryDto {
  @IsString()
  @IsNotEmpty({ message: 'O nome da categoria é obrigatório' })
  @MaxLength(60, { message: 'O nome não pode exceder 60 caracteres' })
  name: string;

  @IsString()
  @IsOptional()
  @MaxLength(255, { message: 'As observações não podem exceder 255 caracteres' })
  notes?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChecklistCategoryItemDto)
  items: ChecklistCategoryItemDto[];
}
