import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { Transport, MicroserviceOptions } from '@nestjs/microservices';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from '@app/common';

async function bootstrap() {
  const port = process.env.PORT ?? 3013;
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.enableCors();

  if (process.env.RABBITMQ_URL) {
    app.connectMicroservice<MicroserviceOptions>({
      transport: Transport.RMQ,
      options: {
        urls: [process.env.RABBITMQ_URL],
        queue: 'notification_queue',
        queueOptions: { durable: true },
      },
    });
    await app.startAllMicroservices();
  }

  const doc = new DocumentBuilder()
    .setTitle('Notification Service')
    .setDescription('Email notifications and newsletter subscriptions — Norus Room')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, doc));

  await app.listen(port);
  console.log(`[notification-service] http://localhost:${port}/api/v1`);
  console.log(`[notification-service] Swagger  http://localhost:${port}/api/docs`);
}
bootstrap();
