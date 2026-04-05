import { Controller, Post, Delete, Body } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { IsEmail } from 'class-validator';

class SubscribeDto {
  @IsEmail()
  email: string;
}

@Controller('newsletter')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post('subscribe')
  subscribe(@Body() dto: SubscribeDto) {
    return this.notificationsService.subscribe(dto.email);
  }

  @Delete('unsubscribe')
  unsubscribe(@Body() dto: SubscribeDto) {
    return this.notificationsService.unsubscribe(dto.email);
  }
}
