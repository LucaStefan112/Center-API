import { IsString, MaxLength, MinLength } from 'class-validator';

export class CreateOrganizationDto {
  @IsString()
  @MaxLength(128, {
    message: 'Organization name must not exceed 128 characters.',
  })
  @MinLength(3, {
    message: 'Organization name must be at least 3 characters long.',
  })
  public readonly name: string;
}
