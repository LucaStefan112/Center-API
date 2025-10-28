import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { SetTeamDto } from './dtos/set-team.dto';
import { Response, SafeUser } from 'src/common/interfaces';
import { Team, UserType } from '@prisma/client';
import { AssociateUsersDto } from './dtos/associate-users.dto';

@Injectable()
export class TeamService {
  constructor(private readonly prisma: PrismaService) {}

  public async getByOrganization(
    organizationId: string,
    user: SafeUser,
  ): Promise<Response<Team[]>> {
    const teams = await this.prisma.team.findMany({
      where: {
        organization: {
          id: organizationId,
          active: true,
          deletedAt: null,
          userAssociations: {
            some: {
              userId: user.id,
              active: true,
              deletedAt: null,
            },
          },
        },
      },
      include: {
        userAssociations: {
          where: {
            active: true,
            deletedAt: null,
          },
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
              },
            },
          },
          orderBy: {
            user: {
              name: 'asc',
            },
          },
        },
      },
    });

    return {
      success: true,
      message: 'Teams retrieved successfully',
      data: teams,
    };
  }

  public async getById(id: string, user: SafeUser): Promise<Response<Team>> {
    const team = await this.prisma.team.findUnique({
      where: {
        id,
        organization: {
          active: true,
          deletedAt: null,
          userAssociations: {
            some: {
              userId: user.id,
              active: true,
              deletedAt: null,
            },
          },
        },
      },
      include: {
        userAssociations: {
          where: {
            active: true,
            deletedAt: null,
          },
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
              },
            },
          },
          orderBy: {
            user: {
              name: 'asc',
            },
          },
        },
      },
    });

    if (!team) throw new Error('Team not found or access denied');

    return {
      success: true,
      message: 'Team retrieved successfully',
      data: team,
    };
  }

  public async set(data: SetTeamDto, user: SafeUser): Promise<Response<Team>> {
    if (data.id) {
      const team = await this.prisma.team.findUnique({
        where: {
          id: data.id,
          organization: {
            active: true,
            deletedAt: null,
            userAssociations: {
              some: {
                active: true,
                deletedAt: null,
                type: {
                  in: [UserType.ADMIN, UserType.OWNER],
                },
                userId: user.id,
              },
            },
          },
        },
      });

      if (!team) throw new Error('Team not found or access denied');

      // Check if name is already taken
      const existingTeam = await this.prisma.team.findFirst({
        where: {
          name: data.name,
          organizationId: team.organizationId,
          id: { not: data.id },
        },
      });

      if (existingTeam) {
        throw new Error('Team name already exists in this organization');
      }

      // Update the team
      const updatedTeam = await this.prisma.team.update({
        where: { id: data.id },
        data: {
          name: data.name,
        },
        include: {
          userAssociations: {
            where: {
              active: true,
              deletedAt: null,
            },
            include: {
              user: {
                select: {
                  id: true,
                  email: true,
                  name: true,
                },
              },
            },
            orderBy: {
              user: {
                name: 'asc',
              },
            },
          },
        },
      });

      return {
        success: true,
        message: 'Team updated successfully',
        data: updatedTeam,
      };
    } else {
      // Check if name is already taken
      const existingTeam = await this.prisma.team.findFirst({
        where: {
          name: data.name,
          organization: {
            id: data.organizationId,
            userAssociations: {
              some: {
                type: {
                  in: [UserType.ADMIN, UserType.OWNER],
                },
                userId: user.id,
              },
            },
          },
        },
      });

      if (existingTeam) {
        throw new Error('Team name already exists in this organization');
      }

      const team = await this.prisma.team.create({
        data: {
          name: data.name,
          organization: {
            connect: {
              id: data.organizationId,
              active: true,
              deletedAt: null,
              userAssociations: {
                some: {
                  active: true,
                  deletedAt: null,
                  type: {
                    in: [UserType.ADMIN, UserType.OWNER],
                  },
                  userId: user.id,
                },
              },
            },
          },
        },
        include: {
          userAssociations: {
            where: {
              active: true,
              deletedAt: null,
            },
            include: {
              user: {
                select: {
                  id: true,
                  email: true,
                  name: true,
                },
              },
            },
            orderBy: {
              user: {
                name: 'asc',
              },
            },
          },
        },
      });

      return {
        success: true,
        message: 'Team created successfully',
        data: team,
      };
    }
  }

  public async delete(id: string, user: SafeUser): Promise<Response<null>> {
    await this.prisma.team.delete({
      where: {
        id,
        organization: {
          active: true,
          deletedAt: null,
          userAssociations: {
            some: {
              active: true,
              deletedAt: null,
              userId: user.id,
              type: {
                in: [UserType.ADMIN, UserType.OWNER],
              },
            },
          },
        },
      },
    });

    return {
      success: true,
      message: 'Team deleted successfully',
      data: null,
    };
  }

  public async addUsers(
    teamId: string,
    data: AssociateUsersDto,
    user: SafeUser,
  ): Promise<Response<null>> {
    await this.prisma.team.update({
      where: {
        id: teamId,
        organization: {
          active: true,
          deletedAt: null,
          userAssociations: {
            some: {
              active: true,
              deletedAt: null,
              userId: user.id,
              type: {
                in: [UserType.ADMIN, UserType.OWNER],
              },
            },
          },
        },
      },
      data: {
        userAssociations: {
          connect: data.ids.map((userAssociationId: string) => ({
            id: userAssociationId,
            teamAssociations: {
              none: {
                id: teamId,
              },
            },
          })),
        },
      },
    });

    return {
      success: true,
      message: 'Users associated with team successfully',
      data: null,
    };
  }

  public async removeUsers(
    teamId: string,
    data: AssociateUsersDto,
    user: SafeUser,
  ): Promise<Response<null>> {
    await this.prisma.team.update({
      where: {
        id: teamId,
        organization: {
          active: true,
          deletedAt: null,
          userAssociations: {
            some: {
              active: true,
              deletedAt: null,
              userId: user.id,
              type: {
                in: [UserType.ADMIN, UserType.OWNER],
              },
            },
          },
        },
      },
      data: {
        userAssociations: {
          disconnect: data.ids.map((userAssociationId: string) => ({
            id: userAssociationId,
          })),
        },
      },
    });

    return {
      success: true,
      message: 'Users disassociated from team successfully',
      data: null,
    };
  }
}
