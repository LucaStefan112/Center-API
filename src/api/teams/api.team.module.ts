import { forwardRef, Module } from '@nestjs/common';
import { AuthModule } from 'src/auth/auth.module';
import { PrismaModule } from 'src/prisma/prisma.module';
import { ApiTeamController } from './api.team.controller';
import { TeamService } from 'src/teams/team.service';

@Module({
  imports: [PrismaModule, forwardRef(() => AuthModule)],
  providers: [TeamService],
  controllers: [ApiTeamController],
  exports: [TeamService],
})
export class ApiTeamModule {}
