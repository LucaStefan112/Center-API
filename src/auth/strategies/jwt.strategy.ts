import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UserService } from 'src/users/user.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly userService: UserService,
  ) {
    const accessTokenSecret = configService.get<string>('ACCESS_TOKEN_SECRET');
    if (!accessTokenSecret) {
      throw new Error(
        'ACCESS_TOKEN_SECRET is not defined in environment variables',
      );
    }
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: accessTokenSecret,
    });
  }

  async validate(payload: { sub: string }) {
    const user = await this.userService.getById(payload.sub);
    if (!user) throw new UnauthorizedException('User not found');
    return user.data;
  }
}
