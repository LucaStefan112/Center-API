import { Controller, Get, Param, Req } from '@nestjs/common';
import { AuthenticatedRequest } from 'src/common/interfaces';
import { Response } from 'src/common/interfaces';
import { Team } from '@prisma/client';
import { TeamService } from 'src/teams/team.service';

@Controller('api/teams')
export class ApiTeamController {
  constructor(private readonly teamService: TeamService) {}

  @Get('by-organization/:organizationId')
  async getByOrganization(
    @Param('organizationId') organizationId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<Response<Team[]>> {
    return await this.teamService.getByOrganization(organizationId, req.user);
  }

  @Get(':id')
  async getById(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<Response<Team | null>> {
    return await this.teamService.getById(id, req.user);
  }
}
