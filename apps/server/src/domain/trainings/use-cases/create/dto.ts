import { IsNotEmpty, IsString, Length } from 'class-validator';
import {
  IsDateOnly,
  NormalizeSpaces,
  TITLE_MAX_LENGTH,
  TITLE_MIN_LENGTH,
} from '../../fields';

export class CreateTrainingDto {
  @NormalizeSpaces()
  @IsString({ message: 'O título do treinamento deve ser um texto' })
  @IsNotEmpty({ message: 'O título do treinamento é obrigatório' })
  @Length(TITLE_MIN_LENGTH, TITLE_MAX_LENGTH, {
    message: 'O título do treinamento deve ter entre 3 e 100 caracteres',
  })
  title: string;

  @IsDateOnly('Informe uma data válida no formato AAAA-MM-DD')
  scheduledDate: string;
}
