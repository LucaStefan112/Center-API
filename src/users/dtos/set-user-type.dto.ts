import { UserType } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class SetUserTypeDto {
  @IsEnum([UserType.ADMIN, UserType.USER])
  type: UserType;
}
