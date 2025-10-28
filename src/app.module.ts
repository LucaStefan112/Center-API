import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UserModule } from './users/user.module';
import { UserController } from './users/user.controller';
import { ScheduleModule } from '@nestjs/schedule';
import { TasksModule } from './tasks/tasks.module';
import { OrganizationController } from './organizations/organization.controller';
import { OrganizationModule } from './organizations/organization.module';
import { TeamController } from './teams/team.controller';
import { TeamModule } from './teams/team.module';
import { RoleModule } from './roles/role.module';
import { RoleController } from './roles/role.controller';
import { LicenseModule } from './licenses/license.module';
import { LicenseController } from './licenses/license.controller';
import { ApiModule } from './api/api.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    AuthModule,
    PrismaModule,
    UserModule,
    OrganizationModule,
    TeamModule,
    RoleModule,
    TasksModule,
    LicenseModule,
    ApiModule,
  ],
  controllers: [
    AppController,
    UserController,
    OrganizationController,
    TeamController,
    RoleController,
    LicenseController,
  ],
  providers: [AppService],
})
export class AppModule {}
