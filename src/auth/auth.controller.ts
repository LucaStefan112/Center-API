import {
  Controller,
  Post,
  Body,
  Req,
  UseGuards,
  Query,
  UnauthorizedException,
  Res,
} from '@nestjs/common';
import { Request } from 'express';
import { AuthService } from './auth.service';
import { RegisterDto } from './dtos/register.dto';
import { LoginDto } from './dtos/login.dto';
import { ChangePasswordDto } from './dtos/change-password.dto';
import { RequestResetPasswordDto } from './dtos/request-reset-password.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { AuthenticatedRequest } from 'src/common/interfaces';
import GetRedirectTokenDto from './dtos/get-redirect-token.dto';
import { AuthenticateServiceDto } from './dtos/authenticate-service.dto';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const response = await this.authService.login(dto);

    if (!response) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (response.data.refreshToken) {
      res.cookie(
        this.configService.get<string>('REFRESH_TOKEN_COOKIE')!,
        response.data.refreshToken,
        {
          httpOnly: true,
          secure: true,
          sameSite: 'strict',
          maxAge:
            Number(this.configService.get<number>('REFRESH_TOKEN_EXPIRATION')) *
            1000,
        },
      );
    }

    return {
      message: 'Login successful',
      success: true,
      data: {
        accessToken: response.data.accessToken,
        user: response.data.user,
      },
    };
  }

  @Post('refresh')
  async refresh(@Req() req: Request) {
    const refreshToken = this.authService.getRefreshTokenFromRequest(req);

    if (!refreshToken) {
      throw new UnauthorizedException('No token provided');
    }

    const tokensResponse = await this.authService.refresh(refreshToken);

    if (!tokensResponse.success) {
      throw new UnauthorizedException('Refresh token is invalid or expired');
    }

    // set the refresh token in the cookie
    req.res?.cookie(
      this.configService.get<string>('REFRESH_TOKEN_COOKIE')!,
      tokensResponse.data.refreshToken,
      {
        httpOnly: true,
        secure: true,
        sameSite: 'strict',
        maxAge:
          Number(this.configService.get<number>('REFRESH_TOKEN_EXPIRATION')) *
          1000,
      },
    );

    return {
      message: 'Token refreshed successfully',
      success: true,
      data: tokensResponse.data.accessToken,
    };
  }

  @Post('activate')
  activate(@Query('token') token: string) {
    return this.authService.activateAccount(token);
  }

  @Post('request-password-reset')
  requestPasswordReset(@Body() dto: RequestResetPasswordDto) {
    return this.authService.requestPasswordReset(dto.email);
  }

  @Post('change-password')
  changePassword(@Body() dto: ChangePasswordDto) {
    return this.authService.changePassword(dto.token, dto.password);
  }

  @UseGuards(JwtAuthGuard)
  @Post('redirect/:service')
  async redirectToService(
    @Body() data: GetRedirectTokenDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return await this.authService.getRedirectToken(data, req.user);
  }

  @Post('authenticate')
  async authenticate(
    @Body() data: AuthenticateServiceDto,
    @Req() req: Request,
  ) {
    const tokensResponse = await this.authService.refresh(data.token);

    if (!tokensResponse.success) {
      throw new UnauthorizedException('Refresh token is invalid or expired');
    }

    // set the refresh token in the cookie
    req.res?.cookie(
      this.configService.get<string>('REFRESH_TOKEN_COOKIE')!,
      tokensResponse.data.refreshToken,
      {
        httpOnly: true,
        secure: true,
        sameSite: 'strict',
        maxAge:
          Number(this.configService.get<number>('REFRESH_TOKEN_EXPIRATION')) *
          1000,
      },
    );

    return {
      message: 'Token refreshed successfully',
      success: true,
      data: tokensResponse.data.accessToken,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  async logout(
    @Req() req: AuthenticatedRequest,
    @Query('allDevices') allDevices = 'false',
  ) {
    const token = this.authService.getRefreshTokenFromRequest(req);

    if (!token) {
      throw new UnauthorizedException('No token provided');
    }
    const response = await this.authService.logout(
      token,
      allDevices === 'true',
    );

    if (!response.success) {
      throw new UnauthorizedException('Logout failed');
    }

    req.res?.clearCookie(
      this.configService.get<string>('REFRESH_TOKEN_COOKIE')!,
      {
        httpOnly: true,
        sameSite: 'strict',
        secure: true,
        maxAge: 0,
      },
    );

    return {
      message: 'Logout successful',
      success: true,
    };
  }
}
