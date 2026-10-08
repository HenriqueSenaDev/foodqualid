import { Transform } from 'class-transformer';
import { IsEmail, IsString, Length, IsOptional, IsUUID } from 'class-validator';

export class EmployeeDetailsDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(2, 120)
  name!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 120)
  jobTitle!: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  email!: string;
}

export class CreateEmployeeDto extends EmployeeDetailsDto {
  @IsOptional()
  @IsUUID()
  companyId?: string;
}
