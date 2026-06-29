import { IsEnum } from 'class-validator';
import { ResponseStatus } from '../../../generated/prisma/client';

export class CreateResponseDto {
  @IsEnum(ResponseStatus)
  status: ResponseStatus;
}
