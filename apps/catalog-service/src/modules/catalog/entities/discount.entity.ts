import { Entity, Column, Index } from 'typeorm';
import { BaseEntity } from '@app/database';

export enum DiscountType {
  PERCENTAGE = 'percentage',
  FIXED = 'fixed',
}

export enum DiscountTarget {
  PRODUCT = 'product',
  CATEGORY = 'category',
  BUNDLE = 'bundle',
}

@Entity('discount')
export class Discount extends BaseEntity {
  /** Human-readable label shown in admin (e.g. "Semana santa 20%") */
  @Column({ type: 'varchar', length: 150 })
  name: string;

  /** percentage: value is 0–100; fixed: value is deducted amount in MXN */
  @Column({ type: 'enum', enum: DiscountType })
  type: DiscountType;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  value: number;

  @Column({ name: 'target_type', type: 'enum', enum: DiscountTarget })
  targetType: DiscountTarget;

  /** Set when targetType = 'product' */
  @Column({ name: 'product_id', type: 'uuid', nullable: true })
  @Index()
  productId: string | null;

  /** Set when targetType = 'category' */
  @Column({ name: 'category_id', type: 'uuid', nullable: true })
  @Index()
  categoryId: string | null;

  /** Set when targetType = 'bundle' */
  @Column({ name: 'bundle_id', type: 'uuid', nullable: true })
  @Index()
  bundleId: string | null;

  @Column({ name: 'starts_at', type: 'timestamptz' })
  startsAt: Date;

  /** NULL means the discount never expires */
  @Column({ name: 'expires_at', type: 'timestamptz', nullable: true })
  expiresAt: Date | null;

  @Column({ type: 'boolean', default: true })
  @Index()
  active: boolean;
}
