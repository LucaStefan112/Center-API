import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dtos/register.dto';
import { MailerService } from 'src/common/mailer/mailer.service';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { Response, SafeUser } from 'src/common/interfaces';
import { UserService } from 'src/users/user.service';
import { Request } from 'express';
import GetRedirectTokenDto from './dtos/get-redirect-token.dto';
import { ServiceType } from '@prisma/client';

export interface TokenPair {
  accessToken: string;
  refreshToken?: string;
}

@Injectable()
export class AuthService {
  private readonly saltRounds: number;
  private readonly secret: string;
  private readonly algorithm: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly mailerService: MailerService,
    private readonly configService: ConfigService,
    private readonly userService: UserService,
  ) {
    this.saltRounds = parseInt(
      this.configService.get('SALT_ROUNDS') || '10',
      10,
    );
    this.secret = this.configService.get('HASH_SECRET') || 'default-secret';
    this.algorithm = this.configService.get('HASH_ALGORITHM') || 'sha256';
  }

  public async register(dto: RegisterDto): Promise<Response<null>> {
    const email = dto.email.toLowerCase().trim();
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser && existingUser.active) {
      throw new UnauthorizedException('Email already in use');
    }

    const hashResponse = await this._hashPassword(dto.password);

    if (!hashResponse.success) {
      throw new UnauthorizedException(hashResponse.message);
    }

    const user = existingUser
      ? await this.prisma.user.update({
          where: { email },
          data: {
            name: dto.name,
            password: hashResponse.data,
          },
        })
      : await this.prisma.user.create({
          data: {
            email,
            name: dto.name,
            password: hashResponse.data,
            active: false,
          },
        });

    if (existingUser) {
      await this.prisma.refreshToken.deleteMany({
        where: { userId: user.id },
      });
    }

    const tokens = await this._generateTokens(user.id, true);

    this.mailerService.sendActivationEmail(user.email, tokens.data.accessToken);

    return {
      success: true,
      message:
        'Registration successful. Please check your email to activate your account.',
      data: null,
    };
  }

  public async activateAccount(token: string): Promise<Response<null>> {
    const decodedResponse = await this._verifyToken(token, true);

    if (!decodedResponse.success || !decodedResponse.data) {
      throw new UnauthorizedException('Invalid activation token');
    }

    const userId = (decodedResponse.data as { sub: string }).sub;

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || user.active) throw new UnauthorizedException('Invalid token');

    await this.prisma.user.update({
      where: { id: user.id },
      data: { active: true },
    });

    return {
      success: true,
      message: 'Account activated successfully.',
      data: null,
    };
  }

  public async login(dto: {
    email: string;
    password: string;
  }): Promise<Response<TokenPair & { user: SafeUser }>> {
    const email = dto.email.toLowerCase().trim();

    const validUser = await this._validateUser(email, dto.password);

    const user = await this.userService.getById(
      validUser.data,
      ServiceType.CENTER,
    );

    const tokensResponse = await this._generateTokens(validUser.data);

    return {
      success: true,
      message: 'Login successful.',
      data: {
        accessToken: tokensResponse.data.accessToken,
        refreshToken: tokensResponse.data.refreshToken,
        user: user.data,
      },
    };
  }

  public async requestPasswordReset(
    requestEmail: string,
  ): Promise<Response<null>> {
    const email = requestEmail.toLowerCase().trim();

    const user = await this.prisma.user.findUnique({
      where: { email, active: true },
    });
    if (!user) throw new UnauthorizedException('User not found');

    const tokenResponse = await this._generateTokens(user.id, true);

    if (!tokenResponse.data) {
      throw new UnauthorizedException(tokenResponse.message);
    }

    this.mailerService.sendResetPasswordEmail(
      user.email,
      tokenResponse.data.accessToken,
    );

    return {
      success: true,
      message: 'Password reset email sent.',
      data: null,
    };
  }

  public async changePassword(
    token: string,
    newPassword: string,
  ): Promise<Response<null>> {
    const decodedResponse = await this._verifyToken(token, true);

    const userId = (decodedResponse.data as { sub: string }).sub;

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !user.active) throw new UnauthorizedException('Invalid token');

    const hashResponse = await this._hashPassword(newPassword);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { password: hashResponse.data },
    });

    await this.prisma.refreshToken.deleteMany({
      where: { userId: user.id },
    });

    return {
      success: true,
      message: 'Password reset successfully.',
      data: null,
    };
  }

  public async getRedirectToken(
    data: GetRedirectTokenDto,
    user: SafeUser,
  ): Promise<Response<string>> {
    const userAssociation =
      await this.prisma.userOrganizationAssociation.findFirst({
        where: {
          userId: user.id,
          active: true,
          deletedAt: null,
          organization: {
            id: data.organizationId,
            active: true,
            deletedAt: null,
          },
          licenses: {
            some: {
              plan: {
                service: data.service,
                organizationId: data.organizationId,
              },
              active: true,
              deletedAt: null,
            },
          },
        },
      });

    if (!userAssociation) {
      throw new UnauthorizedException('Cannot access this service');
    }

    const tokenResponse = await this._generateTokens(user.id);

    if (!tokenResponse.data.refreshToken) {
      throw new UnauthorizedException(tokenResponse.message);
    }

    return {
      success: true,
      message: 'Redirect token generated successfully',
      data: tokenResponse.data.refreshToken,
    };
  }

  public async logout(
    token: string,
    allDevices = false,
  ): Promise<Response<null>> {
    const decodedResponse = await this._verifyToken(token, false);

    if (!decodedResponse.success || !decodedResponse.data) {
      throw new UnauthorizedException('Invalid token');
    }

    const userId = (decodedResponse.data as { sub: string }).sub;

    await this.prisma.refreshToken.deleteMany({
      where: {
        ...(allDevices
          ? {
              userId,
            }
          : { token }),
      },
    });

    return {
      success: true,
      message: 'Logged out successfully.',
      data: null,
    };
  }

  public async refresh(token: string): Promise<Response<TokenPair>> {
    const decodedResponse = await this._verifyToken(token, false);

    if (!decodedResponse.success || !decodedResponse.data) {
      throw new UnauthorizedException('Invalid token');
    }

    const userId = (decodedResponse.data as { sub: string }).sub;

    const existingToken = await this.prisma.refreshToken.findUnique({
      where: { token, userId },
    });

    if (!existingToken) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const newTokens = await this._generateTokens(userId);

    if (!newTokens.data.refreshToken) {
      throw new UnauthorizedException(newTokens.message);
    }

    await this.prisma.refreshToken.delete({
      where: { token: existingToken.token },
    });

    return newTokens;
  }

  public async getUserFromToken(token: string): Promise<Response<SafeUser>> {
    const decodedResponse = await this._verifyToken(token, true);
    return this.userService.getById(
      (decodedResponse.data as { sub: string }).sub,
    );
  }

  public getRefreshTokenFromRequest(req: Request): string | null {
    return (
      req.headers.cookie
        ?.split('; ')
        .find((cookie) => cookie.startsWith('refreshToken='))
        ?.split('=')[1] || null
    );
  }

  private async _validateUser(
    email: string,
    password: string,
  ): Promise<Response<string>> {
    const user = await this.prisma.user.findUnique({
      where: { email, active: true, deletedAt: null },
    });

    if (!user) throw new UnauthorizedException('Invalid email or password');

    await this._comparePassword(password, user.password);

    return {
      success: true,
      message: 'User validated successfully.',
      data: user.id,
    };
  }

  private async _generateTokens(
    userId: string,
    onlyAccessToken = false,
  ): Promise<Response<TokenPair>> {
    const payload = { sub: userId, jwtId: crypto.randomUUID() };

    const accessToken = await this.jwtService.signAsync(payload, {
      expiresIn: Number(
        this.configService.get<number>('ACCESS_TOKEN_EXPIRATION'),
      ),
      secret: this.configService.get<string>('ACCESS_TOKEN_SECRET'),
    });

    if (onlyAccessToken) {
      return {
        success: true,
        message: 'Access token generated successfully.',
        data: {
          accessToken,
        },
      };
    }

    const refreshToken = await this.jwtService.signAsync(payload, {
      expiresIn: Number(
        this.configService.get<number>('REFRESH_TOKEN_EXPIRATION'),
      ),
      secret: this.configService.get<string>('REFRESH_TOKEN_SECRET'),
    });

    await this.prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId,
        expiresAt: new Date(
          Date.now() +
            Number(this.configService.get<number>('REFRESH_TOKEN_EXPIRATION')) *
              1000,
        ),
      },
    });

    return {
      success: true,
      message: 'Tokens generated successfully.',
      data: {
        accessToken,
        refreshToken,
      },
    };
  }

  private async _verifyToken(
    token: string,
    accessToken: boolean,
  ): Promise<Response<object>> {
    try {
      const decoded: object = await this.jwtService.verify(token, {
        secret: this.configService.get<string>(
          accessToken ? 'ACCESS_TOKEN_SECRET' : 'REFRESH_TOKEN_SECRET',
        ),
      });

      return {
        success: true,
        message: 'Token verified successfully.',
        data: decoded,
      };
    } catch (e: unknown) {
      if ((e as Error).name === 'TokenExpiredError') {
        console.error('Token expired:', e);
        throw new UnauthorizedException('Token expired');
      }
      console.error('Token verification failed:', e);
      throw new UnauthorizedException('Invalid token');
    }
  }

  private async _hashPassword(password: string): Promise<Response<string>> {
    const bcryptHash = await bcrypt.hash(password, this.saltRounds);
    const hmac = crypto.createHmac(this.algorithm, this.secret);
    hmac.update(bcryptHash);
    const hmacHash = hmac.digest('hex');
    return {
      success: true,
      message: 'Password hashed successfully.',
      data: `${bcryptHash}:${hmacHash}`,
    };
  }

  private async _comparePassword(
    password: string,
    storedHash: string,
  ): Promise<Response<null>> {
    const [bcryptHash, hmacHash] = storedHash.split(':');
    if (!bcryptHash || !hmacHash) throw new Error('Invalid stored hash format');

    const isBcryptMatch = await bcrypt.compare(password, bcryptHash);

    if (!isBcryptMatch) throw new UnauthorizedException('Invalid password');

    const hmac = crypto.createHmac(this.algorithm, this.secret);
    hmac.update(bcryptHash);
    const hashToCompare = hmac.digest('hex');

    return {
      success: hashToCompare === hmacHash,
      message:
        hashToCompare === hmacHash
          ? 'Password matched successfully.'
          : 'Invalid password',
      data: null,
    };
  }
}
