import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { ResponseStatus, TeamRole } from '../../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMatchDto } from './dto/create-match.dto';
import { UpdateMatchDto } from './dto/update-match.dto';
import { CreateResponseDto } from './dto/create-response.dto';
import { CreateSummaryDto } from './dto/create-summary.dto';

const userSelect = { id: true, username: true, displayName: true };

@Injectable()
export class MatchesService {
  constructor(private prismaService: PrismaService) {}

  async create(teamId: string, userId: string, dto: CreateMatchDto) {
    await this.assertTeamCaptain(teamId, userId);
    return this.prismaService.match.create({
      data: {
        teamId,
        title: dto.title,
        opponent: dto.opponent,
        date: new Date(dto.date),
        deadline: dto.deadline ? new Date(dto.deadline) : null,
        isActive: dto.isActive ?? true,
        location: dto.location,
        notes: dto.notes,
      },
    });
  }

  async findAll(teamId: string) {
    return this.prismaService.match.findMany({
      where: { teamId },
      orderBy: { date: 'desc' },
      include: {
        _count: { select: { responses: true } },
      },
    });
  }

  async findOne(matchId: string) {
    const match = await this.prismaService.match.findUnique({
      where: { id: matchId },
      include: {
        responses: {
          include: { user: { select: userSelect } },
        },
        summary: true,
      },
    });
    if (!match) throw new NotFoundException('Match not found');
    return match;
  }

  async createSummary(matchId: string, userId: string, dto: CreateSummaryDto) {
    const match = await this.prismaService.match.findUnique({
      where: { id: matchId },
      include: {
        summary: true,
        responses: { where: { status: ResponseStatus.GOING } },
      },
    });
    if (!match) throw new NotFoundException('Match not found');
    await this.assertTeamCaptain(match.teamId, userId);

    if (match.summary) {
      throw new BadRequestException('Summary already exists for this match');
    }

    const goingCount = match.responses.length;
    const costPerPerson =
      dto.totalCost != null && goingCount > 0
        ? Math.round(dto.totalCost / goingCount)
        : null;

    return this.prismaService.matchSummary.create({
      data: {
        matchId,
        result: dto.result,
        totalCost: dto.totalCost,
        costPerPerson,
        goingCount,
      },
    });
  }

  async getSummary(matchId: string) {
    const summary = await this.prismaService.matchSummary.findUnique({
      where: { matchId },
    });
    if (!summary) throw new NotFoundException('Summary not found');
    return summary;
  }

  async update(matchId: string, userId: string, dto: UpdateMatchDto) {
    const match = await this.prismaService.match.findUnique({
      where: { id: matchId },
    });
    if (!match) throw new NotFoundException('Match not found');

    await this.assertTeamCaptain(match.teamId, userId);

    const data: Record<string, unknown> = { ...dto };
    if (dto.date) {
      data.date = new Date(dto.date);
    }
    if (dto.deadline) {
      data.deadline = new Date(dto.deadline);
    } else if (dto.deadline === null) {
      data.deadline = null;
    }

    return this.prismaService.match.update({
      where: { id: matchId },
      data,
    });
  }

  async endMatch(matchId: string, userId: string) {
    const match = await this.prismaService.match.findUnique({
      where: { id: matchId },
    });
    if (!match) throw new NotFoundException('Match not found');
    await this.assertTeamCaptain(match.teamId, userId);

    return this.prismaService.match.update({
      where: { id: matchId },
      data: { isActive: false },
    });
  }

  async remove(matchId: string, userId: string) {
    const match = await this.prismaService.match.findUnique({
      where: { id: matchId },
    });
    if (!match) throw new NotFoundException('Match not found');

    await this.assertTeamCaptain(match.teamId, userId);

    return this.prismaService.match.delete({ where: { id: matchId } });
  }

  async setResponse(matchId: string, userId: string, dto: CreateResponseDto) {
    const match = await this.prismaService.match.findUnique({
      where: { id: matchId },
    });
    if (!match) throw new NotFoundException('Match not found');

    if (!match.isActive) {
      throw new BadRequestException('Registration is closed for this match');
    }
    if (match.deadline && new Date() > match.deadline) {
      throw new BadRequestException('Registration deadline has passed');
    }

    const member = await this.prismaService.teamMember.findUnique({
      where: { userId_teamId: { userId, teamId: match.teamId } },
    });
    if (!member) {
      throw new ForbiddenException('You are not a member of this team');
    }

    const createData: Record<string, unknown> = {
      userId,
      matchId,
      status: dto.status,
      guests: dto.guests ?? 0,
      guestNames: dto.guestNames ?? [],
    };
    const updateData: Record<string, unknown> = {
      status: dto.status,
      guests: dto.guests ?? 0,
      guestNames: dto.guestNames ?? [],
    };

    return this.prismaService.matchResponse.upsert({
      where: { userId_matchId: { userId, matchId } },
      create: createData as any,
      update: updateData as any,
      include: { user: { select: userSelect } },
    });
  }

  async setAttendance(
    matchId: string,
    targetUserId: string,
    userId: string,
    attended: boolean,
  ) {
    const match = await this.prismaService.match.findUnique({
      where: { id: matchId },
    });
    if (!match) throw new NotFoundException('Match not found');
    await this.assertTeamCaptain(match.teamId, userId);

    return this.prismaService.matchResponse.update({
      where: { userId_matchId: { userId: targetUserId, matchId } },
      data: { attended },
      include: { user: { select: userSelect } },
    });
  }

  async getResponses(matchId: string) {
    const match = await this.prismaService.match.findUnique({
      where: { id: matchId },
    });
    if (!match) throw new NotFoundException('Match not found');

    return this.prismaService.matchResponse.findMany({
      where: { matchId },
      include: { user: { select: userSelect } },
    });
  }

  private async assertTeamCaptain(teamId: string, userId: string) {
    const member = await this.prismaService.teamMember.findUnique({
      where: { userId_teamId: { userId, teamId } },
    });
    if (!member || member.role !== TeamRole.CAPTAIN) {
      throw new ForbiddenException(
        'Only the team captain can perform this action',
      );
    }
  }
}
