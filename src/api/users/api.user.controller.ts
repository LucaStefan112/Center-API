import { Controller, Get, Param } from '@nestjs/common';
import { SafeUser, UserServiceData } from 'src/common/interfaces';
import { ApiUserService } from './api.user.service';
import { Response } from 'src/common/interfaces';

@Controller('api/users')
export class ApiUserController {
  constructor(private readonly userService: ApiUserService) {}

  @Get(':id')
  async getById(@Param('id') id: string): Promise<Response<SafeUser | null>> {
    return this.userService.getById(id);
  }

  @Get(':id/organization/:organizationId')
  async getAll(
    @Param('id') userId: string,
    @Param('organizationId') organizationId: string,
  ): Promise<Response<UserServiceData | null[]>> {
    return this.userService.getOrganizationAssociation(userId, organizationId);
  }
}
