import {
  Controller,
  Get,
  Param,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { InvitationsService } from './invitations.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';

@UseGuards(JwtAuthGuard)
@Controller('invitations')
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Get()
  findAll(@CurrentUser() user: { id: string }) {
    return this.invitationsService.findByUser(user.id);
  }

  @Patch(':id/accept')
  accept(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.invitationsService.accept(id, user.id);
  }

  @Patch(':id/decline')
  decline(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
  ) {
    return this.invitationsService.decline(id, user.id);
  }
}
