import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import * as cookieParser from 'cookie-parser';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // Parse cookies
  app.use(cookieParser());

  // Enable CORS with cookie support
  app.enableCors({
    origin: [
      configService.get<string>('CLIENT_URL', 'http://localhost:3000'),
      configService.get<string>('PROCESSES_URL', 'http://localhost:3002'),
    ],
    credentials: true,
  });

  // Global payload validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Start server
  const port = configService.get<number>('PORT') || 3001;
  await app.listen(port);
  console.info(`App running at http://localhost:${port}`);
}

void bootstrap();
