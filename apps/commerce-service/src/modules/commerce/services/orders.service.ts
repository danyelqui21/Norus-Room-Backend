import { Injectable, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClientProxy } from '@nestjs/microservices';
import { Order, OrderStatus } from '../entities/order.entity';
import { OrderItem } from '../entities/order-item.entity';
import { OrderBundleItem } from '../entities/order-bundle-item.entity';
import { CheckoutDto, GuestCheckoutDto } from '../dto/checkout.dto';
import { PaypalService } from './paypal.service';
import { CartService } from './cart.service';
import { CatalogClient } from '../clients/catalog.client';
import { CustomError } from '@app/common';
import { EventPatterns, OrderConfirmedEvent, OrderCancelledEvent } from '@app/events';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order) private readonly orderRepo: Repository<Order>,
    @InjectRepository(OrderItem) private readonly itemRepo: Repository<OrderItem>,
    @InjectRepository(OrderBundleItem) private readonly bundleItemRepo: Repository<OrderBundleItem>,
    private readonly catalogClient: CatalogClient,
    private readonly paypalService: PaypalService,
    private readonly cartService: CartService,
    @Inject('EVENTS_SERVICE') private readonly eventClient: ClientProxy,
  ) {}

  // ── Shared helper: resolve items and create paypal order ──────────────────
  private async buildOrder(dto: CheckoutDto | GuestCheckoutDto) {
    const { items = [], bundleItems = [], shippingAddress } = dto;

    if (!items.length && !bundleItems.length) {
      throw CustomError.badRequest('Order must have at least one item');
    }

    const resolvedItems: OrderItem[] = [];
    const resolvedBundles: OrderBundleItem[] = [];
    const paypalItems: { name: string; unitPrice: number; quantity: number }[] = [];
    let subtotal = 0;

    for (const item of items) {
      const product = await this.catalogClient.getProduct(item.productId);
      if (!product) throw CustomError.notFound(`Producto ${item.productId} no encontrado`);
      if (product.stock < item.quantity) throw CustomError.badRequest(`Stock insuficiente para ${product.name}`);

      const unitPrice = Number(product.finalPrice ?? product.price);
      const lineTotal = Number((unitPrice * item.quantity).toFixed(2));
      subtotal += lineTotal;

      resolvedItems.push(this.itemRepo.create({
        productId: item.productId,
        productName: product.name,
        unitPrice,
        quantity: item.quantity,
        lineTotal,
      }));
      paypalItems.push({ name: product.name, unitPrice, quantity: item.quantity });
    }

    for (const bi of bundleItems) {
      const bundle = await this.catalogClient.getBundle(bi.bundleId);
      if (!bundle) throw CustomError.notFound(`Paquete ${bi.bundleId} no encontrado`);

      const unitPrice = Number(bundle.finalPrice ?? bundle.price);
      const lineTotal = Number((unitPrice * bi.quantity).toFixed(2));
      subtotal += lineTotal;

      resolvedBundles.push(this.bundleItemRepo.create({
        bundleId: bi.bundleId,
        bundleName: bundle.name,
        unitPrice,
        quantity: bi.quantity,
        lineTotal,
      }));
      paypalItems.push({ name: bundle.name, unitPrice, quantity: bi.quantity });
    }

    const total = subtotal;
    const paypalOrderId = await this.paypalService.createOrder(paypalItems, total);

    return { resolvedItems, resolvedBundles, shippingAddress, subtotal, total, paypalOrderId };
  }

  // ── Authenticated checkout ────────────────────────────────────────────────
  async initCheckout(userId: string, dto: CheckoutDto) {
    const { resolvedItems, resolvedBundles, shippingAddress, subtotal, total, paypalOrderId } =
      await this.buildOrder(dto);

    const order = await this.orderRepo.save(
      this.orderRepo.create({ userId, shippingAddress, subtotal, total, paypalOrderId, guestEmail: null }),
    );

    resolvedItems.forEach((i) => { i.orderId = order.id; });
    resolvedBundles.forEach((i) => { i.orderId = order.id; });
    if (resolvedItems.length) await this.itemRepo.save(resolvedItems);
    if (resolvedBundles.length) await this.bundleItemRepo.save(resolvedBundles);

    return { orderId: order.id, paypalOrderId, total };
  }

  // ── Guest checkout (no account required) ─────────────────────────────────
  async initGuestCheckout(dto: GuestCheckoutDto) {
    const { resolvedItems, resolvedBundles, shippingAddress, subtotal, total, paypalOrderId } =
      await this.buildOrder(dto);

    const order = await this.orderRepo.save(
      this.orderRepo.create({
        userId: null,
        guestEmail: dto.guestEmail.toLowerCase().trim(),
        shippingAddress,
        subtotal,
        total,
        paypalOrderId,
        status: OrderStatus.PENDING,
      }),
    );

    resolvedItems.forEach((i) => { i.orderId = order.id; });
    resolvedBundles.forEach((i) => { i.orderId = order.id; });
    if (resolvedItems.length) await this.itemRepo.save(resolvedItems);
    if (resolvedBundles.length) await this.bundleItemRepo.save(resolvedBundles);

    return { orderId: order.id, paypalOrderId, total };
  }

  // ── Capture payment (authenticated) ──────────────────────────────────────
  async capturePayment(orderId: string, userId: string, userEmail: string, userName: string) {
    const order = await this.orderRepo.findOne({
      where: { id: orderId, userId },
      relations: ['items', 'bundleItems'],
    });
    if (!order) throw CustomError.notFound('Pedido no encontrado');
    if (order.status !== OrderStatus.PENDING) {
      throw CustomError.badRequest('El pedido no está pendiente de pago');
    }

    await this._captureAndFinalize(order);
    await this.cartService.clearCart(userId);

    const payload: OrderConfirmedEvent = {
      orderId: order.id,
      userId,
      userEmail,
      userName,
      total: Number(order.total),
      items: [
        ...order.items.map((i) => ({ productId: i.productId, quantity: i.quantity, unitPrice: Number(i.unitPrice) })),
        ...order.bundleItems.map((bi) => ({ bundleId: bi.bundleId, quantity: bi.quantity, unitPrice: Number(bi.unitPrice) })),
      ],
    };
    this.eventClient.emit(EventPatterns.ORDER_CONFIRMED, payload);

    return { ok: true, orderId: order.id, status: order.status };
  }

  // ── Capture payment (guest) ───────────────────────────────────────────────
  async captureGuestPayment(orderId: string, guestEmail: string) {
    const order = await this.orderRepo.findOne({
      where: { id: orderId, guestEmail: guestEmail.toLowerCase().trim() },
      relations: ['items', 'bundleItems'],
    });
    if (!order) throw CustomError.notFound('Pedido no encontrado');
    if (order.status !== OrderStatus.PENDING) {
      throw CustomError.badRequest('El pedido no está pendiente de pago');
    }

    await this._captureAndFinalize(order);

    const name = order.shippingAddress.name ?? 'Cliente';
    const payload: OrderConfirmedEvent = {
      orderId: order.id,
      userId: null,
      userEmail: guestEmail,
      userName: name,
      total: Number(order.total),
      items: [
        ...order.items.map((i) => ({ productId: i.productId, quantity: i.quantity, unitPrice: Number(i.unitPrice) })),
        ...order.bundleItems.map((bi) => ({ bundleId: bi.bundleId, quantity: bi.quantity, unitPrice: Number(bi.unitPrice) })),
      ],
    };
    this.eventClient.emit(EventPatterns.ORDER_CONFIRMED, payload);

    return { ok: true, orderId: order.id, status: order.status };
  }

  // ── Shared finalize: capture paypal, set status ───────────────────────────
  private async _captureAndFinalize(order: Order) {
    const captured = await this.paypalService.captureOrder(order.paypalOrderId);
    if (!captured) throw CustomError.badRequest('El pago no fue completado');

    order.status = OrderStatus.PAYMENT_COMPLETE;
    await this.orderRepo.save(order);
  }

  async cancelOrder(orderId: string, userId: string) {
    const order = await this.orderRepo.findOne({
      where: { id: orderId, userId },
      relations: ['items', 'bundleItems'],
    });
    if (!order) throw CustomError.notFound('Pedido no encontrado');

    order.status = OrderStatus.CANCELLED;
    await this.orderRepo.save(order);

    const payload: OrderCancelledEvent = {
      orderId: order.id,
      items: [
        ...order.items.map((i) => ({ productId: i.productId, quantity: i.quantity, unitPrice: Number(i.unitPrice) })),
        ...order.bundleItems.map((bi) => ({ bundleId: bi.bundleId, quantity: bi.quantity, unitPrice: Number(bi.unitPrice) })),
      ],
    };
    this.eventClient.emit(EventPatterns.ORDER_CANCELLED, payload);

    return { ok: true, orderId: order.id, status: order.status };
  }

  // ── Queries ───────────────────────────────────────────────────────────────
  async getUserOrders(userId: string, page = 1, limit = 10) {
    const [orders, total] = await this.orderRepo.findAndCount({
      where: { userId },
      relations: ['items', 'bundleItems'],
      skip: (page - 1) * limit,
      take: limit,
      order: { orderedAt: 'DESC' },
    });
    return { orders, total, page, limit };
  }

  async getOrderById(orderId: string, userId: string) {
    const order = await this.orderRepo.findOne({
      where: { id: orderId, userId },
      relations: ['items', 'bundleItems'],
    });
    if (!order) throw CustomError.notFound('Pedido no encontrado');
    return order;
  }

  async findAllAdmin(page = 1, limit = 20) {
    const [orders, total] = await this.orderRepo.findAndCount({
      relations: ['items', 'bundleItems'],
      skip: (page - 1) * limit,
      take: limit,
      order: { orderedAt: 'DESC' },
    });
    return { orders, total, page, limit };
  }

  async updateStatus(orderId: string, status: OrderStatus) {
    const order = await this.orderRepo.findOne({ where: { id: orderId } });
    if (!order) throw CustomError.notFound('Pedido no encontrado');
    order.status = status;
    return this.orderRepo.save(order);
  }
}
