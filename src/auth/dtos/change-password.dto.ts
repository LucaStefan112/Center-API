import { IsString, MinLength } from 'class-validator';

export class ChangePasswordDto {
  @IsString()
  public readonly token: string;

  @IsString()
  @MinLength(8, {
    message: 'New password must be at least 8 characters long.',
  })
  public readonly password: string;
}
