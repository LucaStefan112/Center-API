import { IsArray, IsString } from 'class-validator';

export class AssociateUsersDto {
  @IsArray()
  @IsString({ each: true })
  public readonly ids: string[];
}
