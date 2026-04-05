import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '@app/database';
import { Product } from './product.entity';

@Entity('review')
export class Review extends BaseEntity {
  @Column({ type: 'text' })
  body: string;

  @Column({ name: 'author_name', type: 'varchar', length: 200 })
  authorName: string;

  @Column({ type: 'numeric', precision: 3, scale: 2 })
  rating: number;

  @Column({ name: 'product_id', type: 'uuid' })
  @Index()
  productId: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ManyToOne(() => Product, (p) => p.reviews)
  @JoinColumn({ name: 'product_id' })
  product: Product;
}
