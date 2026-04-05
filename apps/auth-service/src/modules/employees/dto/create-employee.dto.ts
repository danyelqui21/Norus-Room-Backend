import { IsString, IsOptional, MinLength, MaxLength, IsEmail, IsIn } from 'class-validator';

export class CreateStaffDto {
  @IsString()
  @MaxLength(100)
  firstName: string;

  @IsString()
  @MaxLength(100)
  paternalSurname: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  maternalSurname?: string;

  @IsOptional()
  @IsString()
  gender?: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsIn(['admin', 'standard'])
  role: 'admin' | 'standard';
}
