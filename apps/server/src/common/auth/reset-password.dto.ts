import { IsByteLength, IsNotEmpty, IsString, MinLength } from 'class-validator';
import { PASSWORD_MAX_BYTES, PASSWORD_MAX_BYTES_MESSAGE } from './credential-limits';

export class ResetPasswordDto {
  @IsString({ message: 'Token de verificação inválido' })
  @IsNotEmpty({ message: 'Token de verificação obrigatório' })
  token!: string;

  @IsString({ message: 'Informe a senha' })
  @MinLength(6, { message: 'A senha deve ter pelo menos 6 caracteres' })
  @IsByteLength(0, PASSWORD_MAX_BYTES, { message: PASSWORD_MAX_BYTES_MESSAGE })
  password!: string;
}
