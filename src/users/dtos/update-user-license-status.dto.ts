import { ServiceType } from '@prisma/client';
import { IsBoolean, IsEnum } from 'class-validator';

export class UpdateUserLicenseStatusDTO {
  @IsEnum(ServiceType)
  service: ServiceType;

  @IsBoolean()
  status: boolean;
}
