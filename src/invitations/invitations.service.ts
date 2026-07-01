import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InvitationStatus } from '../../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class InvitationsService {
  constructor(private prismaService: PrismaService) {}

  async findByUser(userId: string) {
    return this.prismaService.teamInvitation.findMany({
      where: { invitedId: userId, status: InvitationStatus.PENDING },
      include: {
        team: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async accept(invitationId: string, userId: string) {
    const invitation = await this.prismaService.teamInvitation.findUnique({
      where: { id: invitationId },
    });
    if (!invitation) throw new NotFoundException('Invitation not found');
    if (invitation.invitedId !== userId) {
      throw new BadRequestException('This invitation is not for you');
    }
    if (invitation.status !== InvitationStatus.PENDING) {
      throw new BadRequestException('Invitation is no longer pending');
    }

    const alreadyMember = await this.prismaService.teamMember.findUnique({
      where: {
        userId_teamId: { userId, teamId: invitation.teamId },
      },
    });
    if (alreadyMember) {
      throw new BadRequestException('You are already a member of this team');
    }

    await this.prismaService.$transaction([
      this.prismaService.teamInvitation.update({
        where: { id: invitationId },
        data: { status: InvitationStatus.ACCEPTED },
      }),
      this.prismaService.teamMember.create({
        data: {
          userId,
          teamId: invitation.teamId,
          role: 'PLAYER',
        },
      }),
    ]);

    return { message: 'Invitation accepted' };
  }

  async decline(invitationId: string, userId: string) {
    const invitation = await this.prismaService.teamInvitation.findUnique({
      where: { id: invitationId },
    });
    if (!invitation) throw new NotFoundException('Invitation not found');
    if (invitation.invitedId !== userId) {
      throw new BadRequestException('This invitation is not for you');
    }
    if (invitation.status !== InvitationStatus.PENDING) {
      throw new BadRequestException('Invitation is no longer pending');
    }

    await this.prismaService.teamInvitation.update({
      where: { id: invitationId },
      data: { status: InvitationStatus.DECLINED },
    });

    return { message: 'Invitation declined' };
  }
}
