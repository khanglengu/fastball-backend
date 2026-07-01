import { IsArray, IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { ResponseStatus } from '../../../generated/prisma/client';

export class CreateResponseDto {
  @IsEnum(ResponseStatus)
  status: ResponseStatus;

  @IsOptional()
  @IsInt()
  @Min(0)
  guests?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  guestNames?: string[];
}
