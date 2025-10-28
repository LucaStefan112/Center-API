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
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrganizationService } from './organization.service';
import { CreateOrganizationDto } from './dtos/create-organization.dto';
import { UpdateOrganizationDto } from './dtos/update-organization.dto';
import { AuthenticatedRequest } from 'src/common/interfaces';

@Controller('organizations')
@UseGuards(JwtAuthGuard)
export class OrganizationController {
  constructor(private readonly organizationService: OrganizationService) {}

  @Post('join/:code')
  public async join(
    @Param('code') code: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return await this.organizationService.join(code, req.user);
  }

  @Get()
  public async findAll(@Req() req: AuthenticatedRequest) {
    return await this.organizationService.findAll(req.user);
  }

  @Get(':id')
  public async findOne(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return await this.organizationService.findOne(id, req.user);
  }

  @Post()
  public async create(
    @Body() data: CreateOrganizationDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return await this.organizationService.create(data, req.user);
  }

  @Put(':id')
  public async update(
    @Param('id') id: string,
    @Body() data: UpdateOrganizationDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return await this.organizationService.update(id, data, req.user);
  }

  @Delete(':id')
  public async delete(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return await this.organizationService.delete(id, req.user);
  }

  @Get(':id/invitation-code')
  public async getInvitationCode(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return await this.organizationService.getInvitationCode(id, req.user);
  }

  @Post(':id/invitation-code')
  public async refreshInvitationCode(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return await this.organizationService.refreshInvitationCode(id, req.user);
  }

  @Delete(':id/invitation-code')
  public async deleteInvitationCode(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return await this.organizationService.deleteInvitationCode(id, req.user);
  }
}
