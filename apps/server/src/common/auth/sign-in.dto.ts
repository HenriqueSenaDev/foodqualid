import { Transform } from 'class-transformer';
import { IsByteLength, IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import {
  EMAIL_MAX_LENGTH,
  EMAIL_MAX_LENGTH_MESSAGE,
  PASSWORD_MAX_BYTES,
  PASSWORD_MAX_BYTES_MESSAGE,
} from './credential-limits';

export class SignInDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @MaxLength(EMAIL_MAX_LENGTH, { message: EMAIL_MAX_LENGTH_MESSAGE })
  @IsEmail({}, { message: 'Informe um e-mail válido' })
  email!: string;

  @IsString({ message: 'Informe a senha' })
  @MinLength(6, { message: 'A senha deve ter pelo menos 6 caracteres' })
  @IsByteLength(0, PASSWORD_MAX_BYTES, { message: PASSWORD_MAX_BYTES_MESSAGE })
  password!: string;
}
