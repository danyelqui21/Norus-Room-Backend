import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from '@app/common';

async function bootstrap() {
  const port = process.env.PORT ?? 3012;
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.enableCors();

  const doc = new DocumentBuilder()
    .setTitle('Commerce Service')
    .setDescription('Cart, wishlist, orders, and PayPal checkout — Norus Room')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, doc));

  await app.listen(port);
  console.log(`[commerce-service] http://localhost:${port}/api/v1`);
  console.log(`[commerce-service] Swagger  http://localhost:${port}/api/docs`);
}
bootstrap();
