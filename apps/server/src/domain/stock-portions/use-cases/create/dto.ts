import { Type } from 'class-transformer';
import { IsNumber, Min } from 'class-validator';

export class CreateStockPortionDto {
  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'A quantidade deve ter no máximo duas casas decimais' },
  )
  @Min(0.01, { message: 'A quantidade deve ser maior que zero' })
  quantity!: number;
}
