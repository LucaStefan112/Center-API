import { IsString } from 'class-validator';

export class AuthenticateServiceDto {
  @IsString()
  public readonly token: string;
}
