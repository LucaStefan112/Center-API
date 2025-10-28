import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Response, SafeUser } from '../common/interfaces';
import {
  License,
  ServiceType,
  UserOrganizationAssociation,
  UserType,
} from '@prisma/client';
import { UpdateUserDTO } from './dtos/update-user.dto';
import { UpdateUserLicenseStatusDTO } from './dtos/update-user-license-status.dto';

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  public async getById(
    id: string,
    service?: ServiceType,
  ): Promise<Response<SafeUser>> {
    const user = await this.prisma.user.findUnique({
      where: {
        id: id,
        active: true,
        deletedAt: null,
      },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        updatedAt: true,
        organizationAssociations: {
          where: {
            organization: {
              active: true,
              deletedAt: null,
            },
            licenses: {
              some: {
                ...(service && {
                  plan: {
                    service: service,
                  },
                }),
                active: true,
                deletedAt: null,
              },
            },
          },
          include: {
            organization: {
              select: {
                id: true,
                name: true,
                createdAt: true,
                updatedAt: true,
              },
            },
            licenses: {
              include: {
                plan: true,
              },
            },
            teamAssociations: true,
            roleAssociations: true,
          },
          orderBy: {
            organization: {
              name: 'asc',
            },
          },
        },
      },
    });

    if (!user) throw new Error('User not found');

    if (
      service &&
      service !== ServiceType.CENTER &&
      !user.organizationAssociations.length
    ) {
      throw new Error('User is not associated with any organization');
    }

    return {
      success: true,
      message: 'User found',
      data: user,
    };
  }

  public async update(
    data: UpdateUserDTO,
    user: SafeUser,
  ): Promise<Response<null>> {
    await this.prisma.user.update({
      where: {
        id: user.id,
      },
      data: {
        name: data.name,
      },
    });

    return {
      success: true,
      message: 'User updated successfully',
      data: null,
    };
  }

  public async getByOrganization(
    organizationId: string,
    user: SafeUser,
  ): Promise<Response<UserOrganizationAssociation[]>> {
    const users = await this.prisma.userOrganizationAssociation.findMany({
      where: {
        active: true,
        deletedAt: null,
        organization: {
          id: organizationId,
          active: true,
          deletedAt: null,
          userAssociations: {
            some: {
              userId: user.id,
              user: {
                active: true,
                deletedAt: null,
              },
            },
          },
        },
        user: {
          active: true,
          deletedAt: null,
        },
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            createdAt: true,
            updatedAt: true,
          },
        },
      },
      orderBy: {
        user: {
          name: 'asc',
        },
      },
    });

    return {
      success: true,
      message: 'Users retrieved successfully',
      data: users,
    };
  }

  public async getByOrganizationAndId(
    organizationId: string,
    userId: string,
    user: SafeUser,
  ): Promise<Response<UserOrganizationAssociation | null>> {
    const userAssociation =
      await this.prisma.userOrganizationAssociation.findFirst({
        where: {
          active: true,
          deletedAt: null,
          organization: {
            id: organizationId,
            active: true,
            deletedAt: null,
            userAssociations: {
              some: {
                userId: user.id,
                user: {
                  active: true,
                  deletedAt: null,
                },
              },
            },
          },
          user: {
            id: userId,
            active: true,
            deletedAt: null,
          },
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
              createdAt: true,
              updatedAt: true,
            },
          },
          licenses: {
            include: {
              plan: true,
            },
          },
          roleAssociations: {
            orderBy: {
              name: 'asc',
            },
          },
          teamAssociations: {
            orderBy: {
              name: 'asc',
            },
          },
        },
      });

    return {
      success: true,
      message: 'User association retrieved successfully',
      data: userAssociation,
    };
  }

  public async setType(
    organizationId: string,
    userId: string,
    type: UserType,
    user: SafeUser,
  ): Promise<Response<null>> {
    if (type === UserType.OWNER) {
      throw new Error('Cannot set user type to OWNER');
    }

    await this.prisma.userOrganizationAssociation.update({
      where: {
        id: userId,
        active: true,
        deletedAt: null,
        organization: {
          id: organizationId,
          active: true,
          deletedAt: null,
          userAssociations: {
            some: {
              user: {
                id: user.id,
                active: true,
                deletedAt: null,
              },
              type: UserType.OWNER,
            },
          },
        },
        user: {
          active: true,
          deletedAt: null,
        },
        type: {
          not: UserType.OWNER,
        },
      },
      data: {
        type,
      },
    });

    return {
      success: true,
      message: 'User type updated successfully',
      data: null,
    };
  }

  public async changeServiceAccessStatus(
    id: string,
    data: UpdateUserLicenseStatusDTO,
    user: SafeUser,
  ): Promise<Response<License>> {
    const userAssociation =
      await this.prisma.userOrganizationAssociation.findFirst({
        where: {
          id,
          active: true,
          deletedAt: null,
          type: {
            not: UserType.OWNER,
          },
          organization: {
            active: true,
            deletedAt: null,
            userAssociations: {
              some: {
                userId: user.id,
                active: true,
                deletedAt: null,
                type: {
                  in: [UserType.OWNER, UserType.ADMIN],
                },
              },
            },
          },
        },
        include: {
          licenses: {
            include: {
              plan: true,
            },
          },
        },
      });

    if (!userAssociation) {
      throw new Error('User association not found or insufficient permissions');
    }

    if (
      userAssociation.type ===
      user.organizationAssociations?.find(
        (a) => a.organizationId === userAssociation.organizationId,
      )?.type
    ) {
      throw new Error(
        'Cannot change access status for an account of the same type',
      );
    }

    const existingLicense = userAssociation.licenses.find(
      (l) => l.plan.service === data.service,
    );

    if (existingLicense) {
      if (data.status === existingLicense.active) {
        throw new Error(
          `License for service ${data.service} already has status ${data.status}`,
        );
      }

      const updatedLicense = await this.prisma.license.update({
        where: {
          id: existingLicense.id,
        },
        data: {
          active: data.status,
        },
        include: {
          plan: true,
        },
      });

      return {
        success: true,
        message: `License for service ${data.service} updated successfully`,
        data: updatedLicense,
      };
    } else {
      if (data.status === false) {
        throw new Error(
          `No existing license for service ${data.service} to deactivate`,
        );
      }

      const plan = await this.prisma.plan.findFirst({
        where: {
          service: data.service,
          organizationId: userAssociation.organizationId,
        },
      });

      if (!plan) {
        throw new Error(`No plan found for service ${data.service}`);
      }

      const newLicense = await this.prisma.license.create({
        data: {
          userAssociationId: userAssociation.id,
          planId: plan.id,
          active: true,
          deletedAt: null,
        },
        include: {
          plan: true,
        },
      });

      return {
        success: true,
        message: `License for service ${data.service} activated successfully`,
        data: newLicense,
      };
    }
  }
}
