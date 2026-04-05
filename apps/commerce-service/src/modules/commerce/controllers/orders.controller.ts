import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards } from '@nestjs/common';
import { OrdersService } from '../services/orders.service';
import { CheckoutDto, GuestCheckoutDto, CaptureGuestPaymentDto } from '../dto/checkout.dto';
import { JwtAuthGuard } from '@app/common';
import { AdminJwtGuard } from '@app/common';
import { CurrentUser } from '@app/common';
import { OrderStatus } from '../entities/order.entity';
import { IsEnum } from 'class-validator';

class UpdateStatusDto {
  @IsEnum(OrderStatus) status: OrderStatus;
}

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  // ── Authenticated checkout ─────────────────────────────────────────────────
  @Post('checkout')
  @UseGuards(JwtAuthGuard)
  initCheckout(@Body() dto: CheckoutDto, @CurrentUser('sub') userId: string) {
    return this.ordersService.initCheckout(userId, dto);
  }

  @Post(':id/capture')
  @UseGuards(JwtAuthGuard)
  capturePayment(
    @Param('id') orderId: string,
    @CurrentUser('sub') userId: string,
    @CurrentUser('email') email: string,
    @CurrentUser('name') name: string,
  ) {
    return this.ordersService.capturePayment(orderId, userId, email, name);
  }

  // ── Guest checkout (no account required) ──────────────────────────────────
  @Post('guest/checkout')
  initGuestCheckout(@Body() dto: GuestCheckoutDto) {
    return this.ordersService.initGuestCheckout(dto);
  }

  @Post('guest/:id/capture')
  captureGuestPayment(@Param('id') orderId: string, @Body() dto: CaptureGuestPaymentDto) {
    return this.ordersService.captureGuestPayment(orderId, dto.guestEmail);
  }

  // ── My orders (authenticated) ──────────────────────────────────────────────
  @Get('my')
  @UseGuards(JwtAuthGuard)
  getMyOrders(
    @CurrentUser('sub') userId: string,
    @Query('page') page = 1,
    @Query('limit') limit = 10,
  ) {
    return this.ordersService.getUserOrders(userId, +page, +limit);
  }

  @Get('my/:id')
  @UseGuards(JwtAuthGuard)
  getMyOrder(@Param('id') id: string, @CurrentUser('sub') userId: string) {
    return this.ordersService.getOrderById(id, userId);
  }

  // ── Admin ──────────────────────────────────────────────────────────────────
  @Get('admin')
  @UseGuards(AdminJwtGuard)
  findAll(@Query('page') page = 1, @Query('limit') limit = 20) {
    return this.ordersService.findAllAdmin(+page, +limit);
  }

  @Patch('admin/:id/status')
  @UseGuards(AdminJwtGuard)
  updateStatus(@Param('id') id: string, @Body() dto: UpdateStatusDto) {
    return this.ordersService.updateStatus(id, dto.status);
  }
}
