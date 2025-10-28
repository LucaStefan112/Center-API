import { forwardRef, Module } from '@nestjs/common';
import { AuthModule } from 'src/auth/auth.module';
import { PrismaModule } from 'src/prisma/prisma.module';
import { RoleService } from './role.service';
import { RoleController } from './role.controller';

@Module({
  imports: [PrismaModule, forwardRef(() => AuthModule)],
  providers: [RoleService],
  controllers: [RoleController],
  exports: [RoleService],
})
export class RoleModule {}
