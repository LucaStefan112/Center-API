import { IsString, IsOptional, MinLength, MaxLength } from 'class-validator';

export class SetRoleDto {
  @IsString()
  @IsOptional()
  public readonly id?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(124)
  public readonly name: string;

  @IsString()
  @IsOptional()
  public readonly organizationId?: string;
}
