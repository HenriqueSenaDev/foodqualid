import { IsEnum, IsOptional, IsString, Length } from 'class-validator';
import { ProductGroup } from '@prisma/client';

export class UpdateProductDto {
  @IsOptional()
  @IsString()
  @Length(2, 120)
  name?: string;

  @IsOptional()
  @IsEnum(ProductGroup)
  group?: ProductGroup;

  @IsOptional()
  @IsString()
  @Length(1, 30)
  unitOfMeasure?: string;

  @IsOptional()
  @IsString()
  @Length(0, 500)
  observations?: string | null;
}
