import { IsEnum, IsOptional, IsString, Length } from 'class-validator';
import { ProductGroup } from '@prisma/client';

export class CreateProductDto {
  @IsString()
  @Length(2, 120)
  name!: string;

  @IsEnum(ProductGroup)
  group!: ProductGroup;

  @IsString()
  @Length(1, 30)
  unitOfMeasure!: string;

  @IsOptional()
  @IsString()
  @Length(0, 500)
  observations?: string;
}
