import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TeamRole } from '../../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTeamDto } from './dto/create-team.dto';
import { UpdateTeamDto } from './dto/update-team.dto';
import { AddMemberDto } from './dto/add-member.dto';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto';

const userSelect = { id: true, username: true, displayName: true };

@Injectable()
export class TeamsService {
  constructor(private prismaService: PrismaService) {}

  async create(userId: string, dto: CreateTeamDto) {
    return this.prismaService.team.create({
      data: {
        name: dto.name,
        description: dto.description,
        createdById: userId,
        members: {
          create: {
            userId,
            role: TeamRole.CAPTAIN,
          },
        },
      },
      include: {
        members: {
          include: { user: { select: userSelect } },
        },
      },
    });
  }

  async findByUser(userId: string) {
    return this.prismaService.team.findMany({
      where: {
        members: { some: { userId } },
      },
      include: {
        members: {
          include: { user: { select: userSelect } },
        },
        _count: { select: { members: true, matches: true } },
      },
    });
  }

  async findOne(teamId: string) {
    const team = await this.prismaService.team.findUnique({
      where: { id: teamId },
      include: {
        members: {
          include: { user: { select: userSelect } },
        },
        _count: { select: { members: true, matches: true } },
      },
    });
    if (!team) throw new NotFoundException('Team not found');
    return team;
  }

  async update(teamId: string, userId: string, dto: UpdateTeamDto) {
    await this.assertCaptain(teamId, userId);
    return this.prismaService.team.update({
      where: { id: teamId },
      data: dto,
      include: {
        members: {
          include: { user: { select: userSelect } },
        },
      },
    });
  }

  async remove(teamId: string, userId: string) {
    const team = await this.prismaService.team.findUnique({
      where: { id: teamId },
      select: { createdById: true },
    });
    if (!team) throw new NotFoundException('Team not found');
    if (team.createdById !== userId) {
      throw new ForbiddenException('Only the team creator can delete the team');
    }
    return this.prismaService.team.delete({ where: { id: teamId } });
  }

  async addMember(teamId: string, userId: string, dto: AddMemberDto) {
    await this.assertCaptain(teamId, userId);

    const invited = await this.prismaService.user.findUnique({
      where: { username: dto.username },
    });
    if (!invited) throw new NotFoundException('User not found');

    const alreadyMember = await this.prismaService.teamMember.findUnique({
      where: { userId_teamId: { userId: invited.id, teamId } },
    });
    if (alreadyMember) {
      throw new BadRequestException('User is already a member of this team');
    }

    const existingInvitation = await this.prismaService.teamInvitation.findFirst({
      where: { teamId, invitedId: invited.id, status: 'PENDING' },
    });
    if (existingInvitation) {
      throw new BadRequestException('Invitation already sent to this user');
    }

    return this.prismaService.teamInvitation.create({
      data: {
        teamId,
        invitedId: invited.id,
      },
      include: {
        invited: { select: userSelect },
        team: { select: { id: true, name: true } },
      },
    });
  }

  async updateMemberRole(
    teamId: string,
    captainId: string,
    memberUserId: string,
    dto: UpdateMemberRoleDto,
  ) {
    await this.assertCaptain(teamId, captainId);
    return this.prismaService.teamMember.update({
      where: { userId_teamId: { userId: memberUserId, teamId } },
      data: { role: dto.role },
      include: { user: { select: userSelect } },
    });
  }

  async removeMember(teamId: string, userId: string, memberUserId: string) {
    await this.assertCaptain(teamId, userId);

    const matchIds = (
      await this.prismaService.match.findMany({
        where: { teamId },
        select: { id: true },
      })
    ).map((m) => m.id);

    const [, member] = await this.prismaService.$transaction([
      this.prismaService.matchResponse.deleteMany({
        where: { userId: memberUserId, matchId: { in: matchIds } },
      }),
      this.prismaService.teamMember.delete({
        where: { userId_teamId: { userId: memberUserId, teamId } },
      }),
    ]);

    return member;
  }

  async getMembers(teamId: string) {
    const team = await this.prismaService.team.findUnique({
      where: { id: teamId },
    });
    if (!team) throw new NotFoundException('Team not found');

    return this.prismaService.teamMember.findMany({
      where: { teamId },
      include: { user: { select: userSelect } },
    });
  }

  async isMember(teamId: string, userId: string): Promise<boolean> {
    const member = await this.prismaService.teamMember.findUnique({
      where: { userId_teamId: { userId, teamId } },
    });
    return !!member;
  }

  async assertCaptain(teamId: string, userId: string) {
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
