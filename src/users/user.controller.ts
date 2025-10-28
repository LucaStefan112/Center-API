import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UserService } from './user.service';
import { AuthenticatedRequest, Response, SafeUser } from '../common/interfaces';
import {
  License,
  ServiceType,
  UserOrganizationAssociation,
} from '@prisma/client';
import { SetUserTypeDto } from './dtos/set-user-type.dto';
import { UpdateUserDTO } from './dtos/update-user.dto';
import { UpdateUserLicenseStatusDTO } from './dtos/update-user-license-status.dto';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('self')
  async getSelf(
    @Req() req: AuthenticatedRequest,
  ): Promise<Response<SafeUser | null>> {
    const service = req.headers['service'] as ServiceType;

    if (service && !Object.values(ServiceType).includes(service)) {
      return {
        success: false,
        message: 'Invalid service',
        data: null,
      };
    }

    return this.userService.getById(req.user.id, service);
  }

  @Put('self')
  async updateSelf(
    @Body() updateUserDto: UpdateUserDTO,
    @Req() req: AuthenticatedRequest,
  ): Promise<Response<null>> {
    return this.userService.update(updateUserDto, req.user);
  }

  @Get('by-organization/:organizationId')
  async getByOrganization(
    @Param('organizationId') organizationId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<Response<UserOrganizationAssociation[]>> {
    return await this.userService.getByOrganization(organizationId, req.user);
  }

  @Get('by-organization/:organizationId/:userId')
  async getByOrganizationAndUser(
    @Param('organizationId') organizationId: string,
    @Param('userId') userId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<Response<UserOrganizationAssociation | null>> {
    return await this.userService.getByOrganizationAndId(
      organizationId,
      userId,
      req.user,
    );
  }

  @Post('by-organization/:organizationId/:userId/type')
  async setType(
    @Param('organizationId') organizationId: string,
    @Param('userId') userId: string,
    @Body() setUserTypeDto: SetUserTypeDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<Response<null>> {
    return await this.userService.setType(
      organizationId,
      userId,
      setUserTypeDto.type,
      req.user,
    );
  }

  @Post(':id/service-license-status')
  async updateUserLicenseStatus(
    @Param('id') id: string,
    @Body() data: UpdateUserLicenseStatusDTO,
    @Req() req: AuthenticatedRequest,
  ): Promise<Response<License>> {
    return await this.userService.changeServiceAccessStatus(id, data, req.user);
  }
}
