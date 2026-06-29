import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { TeamsModule } from './teams/teams.module';
import { MatchesModule } from './matches/matches.module';

@Module({
  imports: [UsersModule, AuthModule, PrismaModule, TeamsModule, MatchesModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
