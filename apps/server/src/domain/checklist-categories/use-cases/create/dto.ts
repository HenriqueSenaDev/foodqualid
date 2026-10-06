import { Type } from 'class-transformer';
import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class ChecklistCategoryItemDto {
  @IsString()
  @IsNotEmpty({ message: 'O enunciado do item é obrigatório' })
  statement: string;
}

export class CreateChecklistCategoryDto {
  @IsString()
  @IsNotEmpty({ message: 'O nome da categoria é obrigatório' })
  name: string;

  @IsString()
  @IsOptional()
  notes?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChecklistCategoryItemDto)
  items: ChecklistCategoryItemDto[];
}
