import { Transform } from 'class-transformer';
import { IsEmail, IsOptional, IsString, Length, Matches } from 'class-validator';

export class CreateCompanyDto {
  @IsString()
  @Length(2, 120)
  name!: string;

  @IsString()
  @Matches(/^\d{14}$/)
  cnpj!: string;

  @IsOptional()
  @IsString()
  @Length(0, 200)
  address?: string;

  @IsString()
  @Length(2, 120)
  ownerName!: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  ownerEmail!: string;
}
