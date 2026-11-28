import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

export const MAX_STOCK_LABEL_COPIES = 50;

export class CreateStockLabelDto {
  @Type(() => Number)
  @IsInt({ message: 'A quantidade de etiquetas deve ser um número inteiro' })
  @Min(1, { message: 'A quantidade de etiquetas deve ser no mínimo 1' })
  @Max(MAX_STOCK_LABEL_COPIES, {
    message: `A quantidade de etiquetas deve ser no máximo ${MAX_STOCK_LABEL_COPIES}`,
  })
  copies!: number;
}
