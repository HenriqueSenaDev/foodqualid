import { IsEnum, IsOptional, IsString, Length, ValidateIf } from 'class-validator';
import { ProductGroup } from '@prisma/client';

export class UpdateProductDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Length(2, 120)
  name?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsEnum(ProductGroup)
  group?: ProductGroup;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Length(1, 30)
  unitOfMeasure?: string;

  @IsOptional()
  @IsString()
  @Length(0, 500)
  observations?: string | null;
}
