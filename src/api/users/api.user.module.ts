import { Module } from '@nestjs/common';
import { ApiUserController } from './api.user.controller';
import { PrismaModule } from 'src/prisma/prisma.module';
import { ApiUserService } from './api.user.service';

@Module({
  imports: [PrismaModule],
  controllers: [ApiUserController],
  providers: [ApiUserService],
  exports: [ApiUserService],
})
export class ApiUserModule {}
