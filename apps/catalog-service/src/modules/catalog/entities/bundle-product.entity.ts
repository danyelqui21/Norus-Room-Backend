import { Entity, Column, ManyToOne, JoinColumn, Unique } from 'typeorm';
import { BaseEntity } from '@app/database';
import { Product } from './product.entity';
import { Bundle } from './bundle.entity';

@Entity('bundle_product')
@Unique(['productId', 'bundleId'])
export class BundleProduct extends BaseEntity {
  @Column({ name: 'product_id', type: 'uuid' })
  productId: string;

  @Column({ name: 'bundle_id', type: 'uuid' })
  bundleId: string;

  @ManyToOne(() => Product, (p) => p.bundleProducts)
  @JoinColumn({ name: 'product_id' })
  product: Product;

  @ManyToOne(() => Bundle, (b) => b.bundleProducts)
  @JoinColumn({ name: 'bundle_id' })
  bundle: Bundle;
}
