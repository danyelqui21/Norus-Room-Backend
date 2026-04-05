import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { NewsletterSubscriber } from './entities/newsletter-subscriber.entity';
import { NotificationEventsHandler } from './events/notification-events.handler';

@Module({
  imports: [TypeOrmModule.forFeature([NewsletterSubscriber])],
  controllers: [NotificationsController, NotificationEventsHandler],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
