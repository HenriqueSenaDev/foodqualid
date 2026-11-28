import { IsEnum, IsIn, IsOptional, IsString, Length } from 'class-validator';
import { ProductGroup } from '@prisma/client';
import { INVALID_UNIT_OF_MEASURE_MESSAGE, PRODUCT_UNITS_OF_MEASURE } from '../../units';

export class CreateProductDto {
  @IsString()
  @Length(2, 120)
  name!: string;

  @IsEnum(ProductGroup)
  group!: ProductGroup;

  @IsIn(PRODUCT_UNITS_OF_MEASURE, { message: INVALID_UNIT_OF_MEASURE_MESSAGE })
  unitOfMeasure!: string;

  @IsOptional()
  @IsString()
  @Length(0, 500)
  observations?: string;
}
