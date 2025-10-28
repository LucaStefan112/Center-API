import { Injectable } from '@nestjs/common';
import { SafeUser, Response, UserServiceData } from 'src/common/interfaces';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class ApiUserService {
  constructor(private readonly prisma: PrismaService) {}

  public async getById(id: string): Promise<Response<SafeUser>> {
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
          },
          include: {
            organization: {
              include: {
                plans: true,
              },
            },
            licenses: true,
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

    return {
      success: true,
      message: 'User found',
      data: user,
    };
  }

  public async getOrganizationAssociation(
    userId: string,
    organizationId: string,
  ): Promise<Response<UserServiceData>> {
    const user = await this.prisma.userOrganizationAssociation.findFirst({
      where: {
        active: true,
        deletedAt: null,
        user: {
          id: userId,
          active: true,
          deletedAt: null,
        },
        organization: {
          id: organizationId,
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
        organization: {
          include: {
            plans: true,
          },
        },
        licenses: true,
        teamAssociations: true,
        roleAssociations: true,
      },
      orderBy: {
        user: {
          name: 'asc',
        },
      },
    });
    if (!user) throw new Error('User organization association not found');

    return {
      success: true,
      message: 'User organization association found',
      data: {
        id: user.id,
        email: user.user.email,
        type: user.type,
        name: user.user.name,
        organizationId: organizationId,
        createdAt: user.user.createdAt,
        updatedAt: user.user.updatedAt,
        teamAssociations: user.teamAssociations,
        roleAssociations: user.roleAssociations,
      },
    };
  }
}
