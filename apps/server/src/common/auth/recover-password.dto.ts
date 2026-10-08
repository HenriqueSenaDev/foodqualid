import { Transform } from 'class-transformer';
import { IsEmail, MaxLength } from 'class-validator';
import { EMAIL_MAX_LENGTH, EMAIL_MAX_LENGTH_MESSAGE } from './credential-limits';

export class RecoverPasswordDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @MaxLength(EMAIL_MAX_LENGTH, { message: EMAIL_MAX_LENGTH_MESSAGE })
  @IsEmail({}, { message: 'Informe um e-mail válido' })
  email!: string;
}
