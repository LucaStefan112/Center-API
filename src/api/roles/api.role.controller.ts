import { Controller, Get, Param, Req } from '@nestjs/common';
import { AuthenticatedRequest } from 'src/common/interfaces';
import { Response } from 'src/common/interfaces';
import { Role } from '@prisma/client';
import { RoleService } from 'src/roles/role.service';

@Controller('api/roles')
export class ApiRoleController {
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
}
