import { Type } from 'class-transformer';
import {
  IsInt,
  IsNumber,
  IsOptional,
  IsUUID,
  Max,
  Min,
  ValidateBy,
} from 'class-validator';
import { isValidDateOnly } from '../../date-only';

const MAX_VALIDITY_DAYS = 3650;

export class CreateStockLotDto {
  @IsUUID('all', { message: 'Produto inválido' })
  productId!: string;

  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'A quantidade deve ter no máximo duas casas decimais' },
  )
  @Min(0.01, { message: 'A quantidade deve ser maior que zero' })
  quantity!: number;

  @ValidateBy(
    {
      name: 'isDateOnly',
      validator: { validate: (value) => isValidDateOnly(value) },
    },
    { message: 'Informe uma validade no formato AAAA-MM-DD' },
  )
  originalExpirationDate!: string;

  @Type(() => Number)
  @IsInt({
    message: 'A validade após porcionamento deve ser um número inteiro',
  })
  @Min(1, { message: 'A validade após porcionamento deve ser maior que zero' })
  @Max(MAX_VALIDITY_DAYS, {
    message: `A validade após porcionamento não pode exceder ${MAX_VALIDITY_DAYS} dias`,
  })
  @IsOptional()
  validityAfterPortioningDays?: number;

  @Type(() => Number)
  @IsInt({ message: 'A validade após abertura deve ser um número inteiro' })
  @Min(1, { message: 'A validade após abertura deve ser maior que zero' })
  @Max(MAX_VALIDITY_DAYS, {
    message: `A validade após abertura não pode exceder ${MAX_VALIDITY_DAYS} dias`,
  })
  @IsOptional()
  validityAfterOpeningDays?: number;
}
