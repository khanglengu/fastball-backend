import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TeamRole } from '../../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMatchDto } from './dto/create-match.dto';
import { UpdateMatchDto } from './dto/update-match.dto';
import { CreateResponseDto } from './dto/create-response.dto';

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
      },
    });
    if (!match) throw new NotFoundException('Match not found');
    return match;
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

    return this.prismaService.match.update({
      where: { id: matchId },
      data,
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

    const member = await this.prismaService.teamMember.findUnique({
      where: { userId_teamId: { userId, teamId: match.teamId } },
    });
    if (!member) {
      throw new ForbiddenException('You are not a member of this team');
    }

    return this.prismaService.matchResponse.upsert({
      where: { userId_matchId: { userId, matchId } },
      create: { userId, matchId, status: dto.status },
      update: { status: dto.status },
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
