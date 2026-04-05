import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '@app/database';
import { Order } from './order.entity';

@Entity('order_bundle_item')
export class OrderBundleItem extends BaseEntity {
  @Column({ name: 'order_id', type: 'uuid' })
  orderId: string;

  @Column({ name: 'bundle_id', type: 'uuid' })
  bundleId: string;

  @Column({ name: 'bundle_name', type: 'varchar', length: 255 })
  bundleName: string;

  @Column({ name: 'unit_price', type: 'numeric', precision: 12, scale: 2 })
  unitPrice: number;

  @Column({ type: 'int' })
  quantity: number;

  @Column({ name: 'line_total', type: 'numeric', precision: 12, scale: 2 })
  lineTotal: number;

  @ManyToOne(() => Order, (o) => o.bundleItems)
  @JoinColumn({ name: 'order_id' })
  order: Order;
}
