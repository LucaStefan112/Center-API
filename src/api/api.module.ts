import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ApiUserModule } from './users/api.user.module';
import { ApiTeamModule } from './teams/api.team.module';
import { ApiRoleModule } from './roles/api.role.module';
import { ApiKeyMiddleware } from './middlewares/api-key.middleware';

@Module({
  imports: [ApiUserModule, ApiTeamModule, ApiRoleModule],
})
export class ApiModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(ApiKeyMiddleware).forRoutes('api');
  }
}
