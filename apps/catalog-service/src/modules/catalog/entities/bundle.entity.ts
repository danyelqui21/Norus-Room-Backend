import { Entity, Column, OneToMany, Index } from 'typeorm';
import { BaseEntity } from '@app/database';
import { BundleProduct } from './bundle-product.entity';

@Entity('bundle')
export class Bundle extends BaseEntity {
  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ name: 'image_url', type: 'text', nullable: true })
  imageUrl: string | null;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  price: number;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'filter_tags', type: 'simple-array', default: '' })
  filterTags: string[];

  @Column({ name: 'added_at', type: 'timestamptz', default: () => 'NOW()' })
  addedAt: Date;

  @Column({ name: 'sales_count', type: 'int', default: 0 })
  salesCount: number;

  @Column({ type: 'boolean', default: true })
  @Index()
  status: boolean;

  @OneToMany(() => BundleProduct, (bp) => bp.bundle)
  bundleProducts: BundleProduct[];

  /** Computed by DiscountsService after load — not stored in DB. */
  finalPrice: number;
}
