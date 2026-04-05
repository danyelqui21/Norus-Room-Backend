import { Entity, Column, OneToMany, Index } from 'typeorm';
import { BaseEntity } from '@app/database';
import { OrderItem } from './order-item.entity';
import { OrderBundleItem } from './order-bundle-item.entity';

export enum OrderStatus {
  PENDING = 'pending',
  PAYMENT_COMPLETE = 'payment_complete',
  SHIPPED = 'shipped',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
}

@Entity('order')
export class Order extends BaseEntity {
  @Column({ name: 'paypal_order_id', type: 'varchar', length: 255, nullable: true, unique: true })
  paypalOrderId: string | null;

  @Column({ name: 'shipping_address', type: 'jsonb' })
  shippingAddress: {
    name: string;
    surname: string;
    phone: string;
    state: string;
    municipality: string;
    street: string;
    colony: string;
    zip: string;
    notes?: string;
  };

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  subtotal: number;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  total: number;

  @Column({ type: 'varchar', length: 10, default: 'MXN' })
  currency: string;

  @Column({ name: 'payment_method', type: 'varchar', length: 50, default: 'paypal' })
  paymentMethod: string;

  @Column({ type: 'enum', enum: OrderStatus, default: OrderStatus.PENDING })
  @Index()
  status: OrderStatus;

  /**
   * Nullable for guest orders — userId is null when a customer checks out without an account.
   * guest_email is populated instead so we can send the confirmation email.
   */
  @Column({ name: 'user_id', type: 'uuid', nullable: true })
  @Index()
  userId: string | null;

  @Column({ name: 'guest_email', type: 'varchar', length: 255, nullable: true })
  @Index()
  guestEmail: string | null;

  @Column({ name: 'ordered_at', type: 'timestamptz', default: () => 'NOW()' })
  orderedAt: Date;

  @OneToMany(() => OrderItem, (i) => i.order, { cascade: true })
  items: OrderItem[];

  @OneToMany(() => OrderBundleItem, (i) => i.order, { cascade: true })
  bundleItems: OrderBundleItem[];
}
