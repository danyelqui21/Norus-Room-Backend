import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { HttpModule } from '@nestjs/axios';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { CartController } from './controllers/cart.controller';
import { WishlistController } from './controllers/wishlist.controller';
import { OrdersController } from './controllers/orders.controller';
import { CartService } from './services/cart.service';
import { WishlistService } from './services/wishlist.service';
import { OrdersService } from './services/orders.service';
import { PaypalService } from './services/paypal.service';
import { CartItem } from './entities/cart-item.entity';
import { CartBundleItem } from './entities/cart-bundle-item.entity';
import { WishlistItem } from './entities/wishlist-item.entity';
import { WishlistBundleItem } from './entities/wishlist-bundle-item.entity';
import { Order } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';
import { OrderBundleItem } from './entities/order-bundle-item.entity';
import { CatalogClient } from './clients/catalog.client';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CartItem, CartBundleItem, WishlistItem, WishlistBundleItem,
      Order, OrderItem, OrderBundleItem,
    ]),
    JwtModule.register({}),
    HttpModule,
    ClientsModule.register([{
      name: 'EVENTS_SERVICE',
      transport: Transport.RMQ,
      options: {
        urls: [process.env.RABBITMQ_URL || 'amqp://localhost:5672'],
        queue: 'norus_events',
        queueOptions: { durable: true },
      },
    }]),
  ],
  controllers: [CartController, WishlistController, OrdersController],
  providers: [CartService, WishlistService, OrdersService, PaypalService, CatalogClient],
  exports: [OrdersService],
})
export class CommerceModule {}
