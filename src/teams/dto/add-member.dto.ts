import { IsString, IsEnum, IsOptional, MinLength } from 'class-validator';
import { TeamRole } from '../../../generated/prisma/client';

export class AddMemberDto {
  @IsString()
  @MinLength(3)
  username: string;

  @IsEnum(TeamRole)
  @IsOptional()
  role?: TeamRole;
}
