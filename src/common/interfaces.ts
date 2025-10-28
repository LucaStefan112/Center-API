import {
  Role,
  Team,
  UserOrganizationAssociation,
  UserType,
} from '@prisma/client';
import { Request } from 'express';

export interface AuthenticatedRequest extends Request {
  user: SafeUser;
}

export interface Response<T = any> {
  success: boolean;
  message: string;
  data: T;
}

export interface SafeUser {
  id: string;
  email: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  organizationAssociations?: UserOrganizationAssociation[];
}

export interface UserServiceData extends SafeUser {
  type: UserType;
  organizationId: string;
  teamAssociations: Team[];
  roleAssociations: Role[];
}
