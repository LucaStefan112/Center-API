import { forwardRef, Module } from '@nestjs/common';
import { AuthModule } from 'src/auth/auth.module';
import { PrismaModule } from 'src/prisma/prisma.module';
import { TeamService } from './team.service';
import { TeamController } from './team.controller';

@Module({
  imports: [PrismaModule, forwardRef(() => AuthModule)],
  providers: [TeamService],
  controllers: [TeamController],
  exports: [TeamService],
})
export class TeamModule {}
