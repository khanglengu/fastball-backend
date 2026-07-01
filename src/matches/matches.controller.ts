import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { MatchesService } from './matches.service';
import { CreateMatchDto } from './dto/create-match.dto';
import { UpdateMatchDto } from './dto/update-match.dto';
import { CreateResponseDto } from './dto/create-response.dto';
import { CreateSummaryDto } from './dto/create-summary.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';

@UseGuards(JwtAuthGuard)
@Controller('teams/:teamId/matches')
export class MatchesController {
  constructor(private readonly matchesService: MatchesService) {}

  @Post()
  create(
    @Param('teamId') teamId: string,
    @CurrentUser() user: { id: string },
    @Body() dto: CreateMatchDto,
  ) {
    return this.matchesService.create(teamId, user.id, dto);
  }

  @Get()
  findAll(@Param('teamId') teamId: string) {
    return this.matchesService.findAll(teamId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.matchesService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
    @Body() dto: UpdateMatchDto,
  ) {
    return this.matchesService.update(id, user.id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    return this.matchesService.remove(id, user.id);
  }

  @Patch(':id/end')
  endMatch(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    return this.matchesService.endMatch(id, user.id);
  }

  @Post(':id/response')
  setResponse(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
    @Body() dto: CreateResponseDto,
  ) {
    return this.matchesService.setResponse(id, user.id, dto);
  }

  @Get(':id/responses')
  getResponses(@Param('id') id: string) {
    return this.matchesService.getResponses(id);
  }

  @Patch(':id/attendance/:userId')
  setAttendance(
    @Param('id') id: string,
    @Param('userId') targetUserId: string,
    @CurrentUser() user: { id: string },
    @Body('attended') attended: boolean,
  ) {
    return this.matchesService.setAttendance(id, targetUserId, user.id, attended);
  }

  @Post(':id/summary')
  createSummary(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
    @Body() dto: CreateSummaryDto,
  ) {
    return this.matchesService.createSummary(id, user.id, dto);
  }

  @Get(':id/summary')
  getSummary(@Param('id') id: string) {
    return this.matchesService.getSummary(id);
  }
}
