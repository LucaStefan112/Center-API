import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @IsString()
  @MinLength(3, {
    message: 'Name must be at least 3 characters long.',
  })
  @MaxLength(64, {
    message: 'Name must not exceed 64 characters.',
  })
  public readonly name: string;

  @IsEmail()
  public readonly email: string;

  @IsString()
  @MinLength(8, {
    message: 'Password must be at least 8 characters long.',
  })
  public readonly password: string;
}
