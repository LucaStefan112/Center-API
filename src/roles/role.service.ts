import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { SetRoleDto } from './dtos/set-role.dto';
import { Response, SafeUser } from 'src/common/interfaces';
import { Role, UserType } from '@prisma/client';
import { AssociateUsersDto } from './dtos/associate-users.dto';

@Injectable()
export class RoleService {
  constructor(private readonly prisma: PrismaService) {}

  public async getByOrganization(
    organizationId: string,
    user: SafeUser,
  ): Promise<Response<Role[]>> {
    const roles = await this.prisma.role.findMany({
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
      message: 'Roles retrieved successfully',
      data: roles,
    };
  }

  public async getById(id: string, user: SafeUser): Promise<Response<Role>> {
    const role = await this.prisma.role.findUnique({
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

    if (!role) throw new Error('Role not found or access denied');

    return {
      success: true,
      message: 'Role retrieved successfully',
      data: role,
    };
  }

  public async set(data: SetRoleDto, user: SafeUser): Promise<Response<Role>> {
    if (data.id) {
      const role = await this.prisma.role.findUnique({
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

      if (!role) throw new Error('Role not found or access denied');

      // Check if name is already taken
      const existingRole = await this.prisma.role.findFirst({
        where: {
          name: data.name,
          organizationId: role.organizationId,
          id: { not: data.id },
        },
      });

      if (existingRole) {
        throw new Error('Role name already exists in this organization');
      }

      // Update the role
      const updatedRole = await this.prisma.role.update({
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
        message: 'Role updated successfully',
        data: updatedRole,
      };
    } else {
      // Check if name is already taken
      const existingRole = await this.prisma.role.findFirst({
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

      if (existingRole) {
        throw new Error('Role name already exists in this organization');
      }

      const role = await this.prisma.role.create({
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
        message: 'Role created successfully',
        data: role,
      };
    }
  }

  public async delete(id: string, user: SafeUser): Promise<Response<null>> {
    await this.prisma.role.delete({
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
      message: 'Role deleted successfully',
      data: null,
    };
  }

  public async addUsers(
    roleId: string,
    data: AssociateUsersDto,
    user: SafeUser,
  ): Promise<Response<null>> {
    await this.prisma.role.update({
      where: {
        id: roleId,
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
            roleAssociations: {
              none: {
                id: roleId,
              },
            },
          })),
        },
      },
    });

    return {
      success: true,
      message: 'Users associated with role successfully',
      data: null,
    };
  }

  public async removeUsers(
    roleId: string,
    data: AssociateUsersDto,
    user: SafeUser,
  ): Promise<Response<null>> {
    await this.prisma.role.update({
      where: {
        id: roleId,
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
      message: 'Users disassociated from role successfully',
      data: null,
    };
  }
}
