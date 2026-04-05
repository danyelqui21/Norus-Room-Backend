import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { Transport, MicroserviceOptions } from '@nestjs/microservices';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { mkdirSync } from 'fs';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from '@app/common';

async function bootstrap() {
  const port = process.env.PORT ?? 3011;
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.enableCors();

  // Ensure upload directories exist
  const uploadsRoot = join(process.cwd(), 'uploads');
  mkdirSync(join(uploadsRoot, 'products'), { recursive: true });
  mkdirSync(join(uploadsRoot, 'categories'), { recursive: true });

  // Serve uploaded files as static assets at /uploads/*
  app.useStaticAssets(uploadsRoot, { prefix: '/uploads' });

  if (process.env.RABBITMQ_URL) {
    app.connectMicroservice<MicroserviceOptions>({
      transport: Transport.RMQ,
      options: {
        urls: [process.env.RABBITMQ_URL],
        queue: 'catalog_queue',
        queueOptions: { durable: true },
      },
    });
    await app.startAllMicroservices();
  }

  const doc = new DocumentBuilder()
    .setTitle('Catalog Service')
    .setDescription('Products, bundles, categories, distributors, reviews — Norus Room')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, doc));

  await app.listen(port);
  console.log(`[catalog-service] http://localhost:${port}/api/v1`);
  console.log(`[catalog-service] Swagger  http://localhost:${port}/api/docs`);
  console.log(`[catalog-service] Uploads  http://localhost:${port}/uploads`);
}
bootstrap();
