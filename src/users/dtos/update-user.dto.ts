import { IsString, MaxLength, MinLength } from 'class-validator';

export class UpdateUserDTO {
  @IsString()
  @MinLength(3)
  @MaxLength(64)
  name: string;
}
