import { Entity, Column, ManyToOne, OneToMany, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '@app/database';
import { Distributor } from './distributor.entity';
import { Review } from './review.entity';
import { BundleProduct } from './bundle-product.entity';

@Entity('product')
export class Product extends BaseEntity {
  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 100, unique: true })
  sku: string;

  @Column({ name: 'distributor_id', type: 'uuid' })
  @Index()
  distributorId: string;

  /** MongoDB ObjectId stored as string — FK constraint removed, categories now live in MongoDB */
  @Column({ name: 'category_id', type: 'varchar', length: 24, nullable: true })
  @Index()
  categoryId: string | null;

  @Column({ type: 'jsonb', default: '[]' })
  images: { url: string; isMain: boolean; sortOrder: number }[];

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  price: number;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'filter_tags', type: 'simple-array', default: '' })
  filterTags: string[];

  @Column({ name: 'added_at', type: 'timestamptz', default: () => 'NOW()' })
  addedAt: Date;

  @Column({ type: 'int', default: 0 })
  stock: number;

  @Column({ name: 'sales_count', type: 'int', default: 0 })
  salesCount: number;

  @Column({ name: 'rating_avg', type: 'numeric', precision: 4, scale: 2, default: 0 })
  ratingAvg: number;

  @Column({ type: 'boolean', default: true })
  @Index()
  status: boolean;

  @ManyToOne(() => Distributor)
  @JoinColumn({ name: 'distributor_id' })
  distributor: Distributor;

  @OneToMany(() => Review, (r) => r.product)
  reviews: Review[];

  @OneToMany(() => BundleProduct, (bp) => bp.product)
  bundleProducts: BundleProduct[];

  /** Populated in application code by CategoriesService.findManyByIds() — not a DB column */
  category?: any;

  /** Computed by DiscountsService after load — not stored in DB */
  finalPrice: number;

  /** Applied discount percentage — computed, not stored */
  discountPct?: number;
}
