import { forwardRef, Module } from '@nestjs/common';
import { AuthModule } from 'src/auth/auth.module';
import { PrismaModule } from 'src/prisma/prisma.module';
import { ApiRoleController } from './api.role.controller';
import { RoleService } from 'src/roles/role.service';

@Module({
  imports: [PrismaModule, forwardRef(() => AuthModule)],
  providers: [RoleService],
  controllers: [ApiRoleController],
  exports: [RoleService],
})
export class ApiRoleModule {}
