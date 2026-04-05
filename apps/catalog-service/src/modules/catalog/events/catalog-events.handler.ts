import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { ProductsService } from '../services/products.service';
import { OrderConfirmedEvent, OrderCancelledEvent } from '@app/events';

@Controller()
export class CatalogEventsHandler {
  constructor(private readonly productsService: ProductsService) {}

  @EventPattern('order.confirmed')
  async handleOrderConfirmed(@Payload() data: OrderConfirmedEvent) {
    for (const item of data.items) {
      if (item.productId) {
        await this.productsService.decrementStock(item.productId, item.quantity);
      }
    }
  }

  @EventPattern('order.cancelled')
  async handleOrderCancelled(@Payload() data: OrderCancelledEvent) {
    for (const item of data.items) {
      if (item.productId) {
        await this.productsService.incrementStock(item.productId, item.quantity);
      }
    }
  }
}
