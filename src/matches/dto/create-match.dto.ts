import { IsString, IsOptional, IsDateString, MinLength } from 'class-validator';

export class CreateMatchDto {
  @IsString()
  @MinLength(2)
  title: string;

  @IsString()
  @IsOptional()
  opponent?: string;

  @IsDateString()
  date: string;

  @IsString()
  @IsOptional()
  location?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}
