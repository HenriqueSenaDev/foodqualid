import { plainToInstance, Transform, Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import {
  COMMENT_MAX_LENGTH,
  IsDateOnly,
  NormalizeSpaces,
  ParseBoolean,
  TITLE_MAX_LENGTH,
  TITLE_MIN_LENGTH,
} from '../../fields';

export class TrainingParticipantFeedbackDto {
  @IsUUID('all', { message: 'Funcionário inválido' })
  employeeId: string;

  @NormalizeSpaces()
  @IsString({ message: 'O comentário deve ser um texto' })
  @IsNotEmpty({ message: 'O comentário de cada participante é obrigatório' })
  @MaxLength(COMMENT_MAX_LENGTH, {
    message: 'O comentário não pode exceder 255 caracteres',
  })
  comment: string;
}

function parseParticipants(value: unknown): unknown {
  let parsed = value;

  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value);
    } catch {
      return undefined;
    }
  }

  return Array.isArray(parsed)
    ? plainToInstance(TrainingParticipantFeedbackDto, parsed)
    : parsed;
}

export class UpdateTrainingDto {
  @IsOptional()
  @NormalizeSpaces()
  @IsString({ message: 'O título do treinamento deve ser um texto' })
  @IsNotEmpty({ message: 'O título do treinamento é obrigatório' })
  @Length(TITLE_MIN_LENGTH, TITLE_MAX_LENGTH, {
    message: 'O título do treinamento deve ter entre 3 e 100 caracteres',
  })
  title?: string;

  @IsOptional()
  @IsDateOnly('Informe uma data válida no formato AAAA-MM-DD')
  scheduledDate?: string;

  @ParseBoolean()
  @IsBoolean({ message: 'Informe se o treinamento foi realizado' })
  realized: boolean;

  @ValidateIf((dto: UpdateTrainingDto) => dto.realized === true)
  @Transform(({ value }) => parseParticipants(value))
  @IsArray({ message: 'Informe o comentário de cada participante' })
  @ArrayNotEmpty({ message: 'Informe o comentário de cada participante' })
  @ValidateNested({ each: true })
  @Type(() => TrainingParticipantFeedbackDto)
  participants?: TrainingParticipantFeedbackDto[];

  @IsOptional()
  @ParseBoolean()
  @IsBoolean({ message: 'Indicação de remoção do material inválida' })
  removeMaterial?: boolean;
}
