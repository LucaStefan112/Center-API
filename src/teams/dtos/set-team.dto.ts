import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class SetTeamDto {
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
