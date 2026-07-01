import { IsString, IsEnum, IsOptional } from 'class-validator';
import { TeamRole } from '../../../generated/prisma/client';

export class AddMemberDto {
  @IsString()
  username: string;

  @IsEnum(TeamRole)
  @IsOptional()
  role?: TeamRole;
}
