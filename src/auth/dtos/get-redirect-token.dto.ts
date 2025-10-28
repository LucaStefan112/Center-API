import { ServiceType } from '@prisma/client';
import { IsEnum, IsString } from 'class-validator';

export default class GetRedirectTokenDto {
  @IsString()
  organizationId: string;

  @IsEnum(ServiceType)
  service: ServiceType;
}
