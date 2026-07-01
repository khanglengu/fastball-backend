import { IsEnum, IsNumber, IsOptional, Min } from 'class-validator';
import { MatchResult } from '../../../generated/prisma/client';

export class CreateSummaryDto {
  @IsEnum(MatchResult)
  result: MatchResult;

  @IsNumber()
  @IsOptional()
  @Min(0)
  totalCost?: number;
}
