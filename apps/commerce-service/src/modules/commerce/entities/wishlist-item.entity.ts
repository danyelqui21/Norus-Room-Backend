import { Entity, Column, Unique } from 'typeorm';
import { BaseEntity } from '@app/database';

@Entity('wishlist_item')
@Unique(['userId', 'productId'])
export class WishlistItem extends BaseEntity {
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'product_id', type: 'uuid' })
  productId: string;

  @Column({ type: 'int', default: 1 })
  quantity: number;
}
