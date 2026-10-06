import { IsEnum, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { MonthlyReportStatus } from '@prisma/client';

export class CreateMonthlyReportDto {
  @IsString({ message: 'O nome do relatório deve ser um texto' })
  @IsNotEmpty({ message: 'O nome do relatório é obrigatório' })
  @MaxLength(100, {
    message: 'O nome do relatório não pode exceder 100 caracteres',
  })
  name: string;

  @IsEnum(MonthlyReportStatus, {
    message: 'O status mensal deve ser Satisfatório, Em alerta ou Ruim',
  })
  @IsNotEmpty({ message: 'O status mensal é obrigatório' })
  status: MonthlyReportStatus;
}
