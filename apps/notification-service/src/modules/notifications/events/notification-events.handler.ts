import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { NotificationsService } from '../notifications.service';
import { OrderConfirmedEvent, PasswordResetRequestedEvent } from '@app/events';

@Controller()
export class NotificationEventsHandler {
  constructor(private readonly notificationsService: NotificationsService) {}

  @EventPattern('password.reset.requested')
  async handlePasswordReset(@Payload() data: PasswordResetRequestedEvent) {
    await this.notificationsService.sendPasswordResetEmail(data.email, data.name, data.token);
  }

  @EventPattern('order.confirmed')
  async handleOrderConfirmed(@Payload() data: OrderConfirmedEvent) {
    await this.notificationsService.sendOrderConfirmationEmail(
      data.userEmail, data.userName, data.orderId, data.total
    );
  }
}
