import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SafeUser } from 'src/common/interfaces';
import {
  Organization,
  PlanType,
  ServiceType,
  UserOrganizationAssociation,
  UserType,
} from '@prisma/client';
import { Response } from '../common/interfaces';
import { CreateOrganizationDto } from './dtos/create-organization.dto';
import { UpdateOrganizationDto } from './dtos/update-organization.dto';

@Injectable()
export class OrganizationService {
  constructor(private readonly prisma: PrismaService) {}

  public async findAll(
    user: SafeUser,
  ): Promise<Response<Organization[] | null>> {
    const organizations = await this.prisma.organization.findMany({
      where: {
        active: true,
        deletedAt: null,
        userAssociations: {
          some: {
            userId: user.id,
          },
        },
      },
    });

    return {
      success: true,
      message: 'Organizations retrieved successfully',
      data: organizations,
    };
  }

  public async findOne(
    id: string,
    user: SafeUser,
  ): Promise<Response<Organization | null>> {
    const organization = await this.prisma.organization.findFirst({
      where: {
        id,
        active: true,
        deletedAt: null,
        userAssociations: {
          some: {
            userId: user.id,
          },
        },
      },
    });

    if (!organization) {
      return {
        success: false,
        message: 'Organization not found',
        data: null,
      };
    }

    return {
      success: true,
      message: 'Organization retrieved successfully',
      data: organization,
    };
  }

  public async create(
    data: CreateOrganizationDto,
    user: SafeUser,
  ): Promise<Response<UserOrganizationAssociation | null>> {
    // Check if the name is already taken
    const existingOrganization = await this.prisma.organization.findUnique({
      where: { name: data.name },
    });

    if (existingOrganization) {
      return {
        success: false,
        message: 'Organization name already exists',
        data: null,
      };
    }

    const organizationAssociation = await this.prisma.$transaction(
      async (prisma) => {
        const newOrganization = await prisma.organization.create({
          data: {
            name: data.name,
          },
        });

        // Associate the user as the owner of the new organization
        const newAssociation = await prisma.userOrganizationAssociation.create({
          data: {
            userId: user.id,
            organizationId: newOrganization.id,
            type: UserType.OWNER,
          },
          include: {
            organization: true,
          },
        });

        // Create the default licenses for the organization and the user
        for (const service of Object.values(ServiceType)) {
          const newPlan = await prisma.plan.create({
            data: {
              service,
              type: PlanType.FREE,
              organizationId: newOrganization.id,
            },
          });

          await prisma.license.create({
            data: {
              planId: newPlan.id,
              userAssociationId: newAssociation.id,
              active: true,
              deletedAt: null,
            },
          });
        }

        return newAssociation;
      },
    );

    return {
      success: true,
      message: 'Organization created successfully',
      data: organizationAssociation,
    };
  }

  public async update(
    id: string,
    data: UpdateOrganizationDto,
    user: SafeUser,
  ): Promise<Response<Organization | null>> {
    // Check if the organization exists and belongs to the user
    const existingOrganization = await this.prisma.organization.findFirst({
      where: {
        name: data.name,
        id: {
          not: id,
        },
      },
    });

    if (existingOrganization) {
      return {
        success: false,
        message: 'Organization name already exists',
        data: null,
      };
    }

    const updatedOrganization = await this.prisma.organization.update({
      where: {
        id,
        active: true,
        deletedAt: null,
        userAssociations: {
          some: {
            userId: user.id,
            type: UserType.OWNER,
          },
        },
      },
      data: {
        name: data.name,
      },
    });

    return {
      success: true,
      message: 'Organization updated successfully',
      data: updatedOrganization,
    };
  }

  public async delete(id: string, user: SafeUser): Promise<Response<null>> {
    // Check if user is the owner or if the user will just be removed from the organization
    const associationType = user.organizationAssociations?.find(
      (association) => association.organizationId === id,
    )?.type;

    if (!associationType) {
      throw new UnauthorizedException(
        'You do not have permission to delete this organization',
      );
    }

    if (associationType === UserType.OWNER) {
      await this.prisma.$transaction(async (prisma) => {
        await prisma.organization.update({
          where: {
            id,
            active: true,
            deletedAt: null,
            userAssociations: {
              some: {
                userId: user.id,
                type: UserType.OWNER,
              },
            },
          },
          data: {
            active: false,
            deletedAt: new Date(),
          },
        });

        await prisma.userOrganizationAssociation.updateMany({
          where: {
            organizationId: id,
            userId: user.id,
          },
          data: {
            active: false,
            deletedAt: new Date(),
          },
        });

        await prisma.license.updateMany({
          where: {
            plan: {
              organizationId: id,
            },
          },
          data: {
            active: false,
            deletedAt: new Date(),
          },
        });
      });
    } else {
      await this.prisma.$transaction(async (prisma) => {
        await prisma.userOrganizationAssociation.updateMany({
          where: {
            userId: user.id,
            organizationId: id,
          },
          data: {
            active: false,
            deletedAt: new Date(),
          },
        });

        // Erase any license associated with the user
        await prisma.license.updateMany({
          where: {
            userAssociation: {
              userId: user.id,
              organizationId: id,
            },
          },
          data: {
            active: false,
            deletedAt: new Date(),
          },
        });
      });
    }

    return {
      success: true,
      message: 'Organization deleted successfully',
      data: null,
    };
  }

  public async getInvitationCode(
    organizationId: string,
    user: SafeUser,
  ): Promise<
    Response<{
      code: string | null;
      expiresAt: Date | null;
    } | null>
  > {
    const organization = await this.prisma.organization.findFirst({
      where: {
        id: organizationId,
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
    });

    if (!organization) {
      throw new UnauthorizedException(
        'You do not have permission to generate an invitation link for this organization',
      );
    }

    return {
      success: true,
      message: 'Invitation code already exists',
      data: {
        code: organization.invitationCode,
        expiresAt: organization.invitationCodeExpiresAt,
      },
    };
  }

  public async refreshInvitationCode(
    organizationId: string,
    user: SafeUser,
  ): Promise<Response<{ code: string; expiresAt: Date } | null>> {
    const organization = await this.prisma.organization.findFirst({
      where: {
        id: organizationId,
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
    });

    if (!organization) {
      throw new UnauthorizedException(
        'You do not have permission to generate an invitation link for this organization',
      );
    }

    const newCode = this._generateInvitationCode();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days from now

    await this.prisma.organization.update({
      where: { id: organizationId },
      data: {
        invitationCode: newCode,
        invitationCodeExpiresAt: expiresAt,
      },
    });

    return {
      success: true,
      message: 'Invitation code refreshed successfully',
      data: { code: newCode, expiresAt },
    };
  }

  public async deleteInvitationCode(
    organizationId: string,
    user: SafeUser,
  ): Promise<Response<null>> {
    await this.prisma.organization.update({
      where: {
        id: organizationId,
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
      data: {
        invitationCode: null,
        invitationCodeExpiresAt: null,
      },
    });

    return {
      success: true,
      message: 'Invitation code removed successfully',
      data: null,
    };
  }

  public async join(
    code: string,
    user: SafeUser,
  ): Promise<Response<UserOrganizationAssociation | null>> {
    const organization = await this.prisma.organization.findFirst({
      where: {
        active: true,
        deletedAt: null,
        invitationCode: code,
        invitationCodeExpiresAt: {
          gte: new Date(),
        },
      },
      include: {
        userAssociations: {
          where: {
            userId: user.id,
          },
        },
      },
    });

    if (!organization) {
      throw new UnauthorizedException('Invalid or expired invitation code');
    }

    // If the user is new, add them to the organization
    if (organization.userAssociations.length === 0) {
      const newAssociation =
        await this.prisma.userOrganizationAssociation.create({
          data: {
            userId: user.id,
            organizationId: organization.id,
            type: UserType.USER,
          },
          include: {
            organization: true,
            licenses: true,
          },
        });

      return {
        success: true,
        message: 'You have joined the organization successfully',
        data: newAssociation,
      };
    }

    const userAddedAndInactive = organization.userAssociations.find(
      (association) =>
        association.userId === user.id &&
        (!association.active || association.deletedAt),
    );

    if (!userAddedAndInactive) {
      return {
        success: false,
        message: 'You are already a member of this organization',
        data: null,
      };
    }

    const oldAssociation = await this.prisma.userOrganizationAssociation.update(
      {
        where: {
          id: userAddedAndInactive.id,
        },
        data: {
          active: true,
          deletedAt: null,
        },
        include: {
          organization: true,
          licenses: true,
        },
      },
    );

    return {
      success: true,
      message: 'You have been re-added to the organization successfully',
      data: oldAssociation,
    };
  }

  private _generateInvitationCode(): string {
    // Generate a random string of 32 alphanumeric characters
    return Math.random().toString(36).substring(2, 34);
  }
}
