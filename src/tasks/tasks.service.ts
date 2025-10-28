import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  @Cron('0 0 * * *') // Runs every day at midnight
  async handleCron() {
    const now = new Date();
    await this.prisma.refreshToken.deleteMany({
      where: {
        expiresAt: {
          lt: now,
        },
      },
    });
    console.info('Expired refresh tokens deleted successfully');
  }
}
