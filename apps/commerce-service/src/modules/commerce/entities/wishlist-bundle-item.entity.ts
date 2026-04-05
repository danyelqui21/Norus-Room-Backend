import { Entity, Column, Unique } from 'typeorm';
import { BaseEntity } from '@app/database';

@Entity('wishlist_bundle_item')
@Unique(['userId', 'bundleId'])
export class WishlistBundleItem extends BaseEntity {
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'bundle_id', type: 'uuid' })
  bundleId: string;

  @Column({ type: 'int', default: 1 })
  quantity: number;
}
