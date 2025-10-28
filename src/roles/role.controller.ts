import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RoleService } from './role.service';
import { AuthenticatedRequest } from 'src/common/interfaces';
import { Response } from 'src/common/interfaces';
import { Role } from '@prisma/client';
import { SetRoleDto } from './dtos/set-role.dto';
import { AssociateUsersDto } from './dtos/associate-users.dto';

@Controller('roles')
@UseGuards(JwtAuthGuard)
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  @Get('by-organization/:organizationId')
  async getByOrganization(
    @Param('organizationId') organizationId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<Response<Role[]>> {
    return await this.roleService.getByOrganization(organizationId, req.user);
  }

  @Get(':id')
  async getById(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<Response<Role | null>> {
    return await this.roleService.getById(id, req.user);
  }

  @Put()
  async set(
    @Body() data: SetRoleDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<Response<Role | null>> {
    return await this.roleService.set(data, req.user);
  }

  @Delete(':id')
  async delete(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<Response<Role | null>> {
    return await this.roleService.delete(id, req.user);
  }

  @Post(':id/add-users')
  async addUsers(
    @Param('id') id: string,
    @Body() data: AssociateUsersDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<Response<Role | null>> {
    return await this.roleService.addUsers(id, data, req.user);
  }

  @Post(':id/remove-users')
  async removeUsers(
    @Param('id') id: string,
    @Body() data: AssociateUsersDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<Response<Role | null>> {
    return await this.roleService.removeUsers(id, data, req.user);
  }
}
