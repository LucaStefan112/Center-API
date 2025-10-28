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
import { TeamService } from './team.service';
import { AuthenticatedRequest } from 'src/common/interfaces';
import { Response } from 'src/common/interfaces';
import { Team } from '@prisma/client';
import { SetTeamDto } from './dtos/set-team.dto';
import { AssociateUsersDto } from './dtos/associate-users.dto';

@Controller('teams')
@UseGuards(JwtAuthGuard)
export class TeamController {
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

  @Put()
  async set(
    @Body() data: SetTeamDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<Response<Team | null>> {
    return await this.teamService.set(data, req.user);
  }

  @Delete(':id')
  async delete(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<Response<Team | null>> {
    return await this.teamService.delete(id, req.user);
  }

  @Post(':id/add-users')
  async addUsers(
    @Param('id') id: string,
    @Body() data: AssociateUsersDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<Response<Team | null>> {
    return await this.teamService.addUsers(id, data, req.user);
  }

  @Post(':id/remove-users')
  async removeUsers(
    @Param('id') id: string,
    @Body() data: AssociateUsersDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<Response<Team | null>> {
    return await this.teamService.removeUsers(id, data, req.user);
  }
}
