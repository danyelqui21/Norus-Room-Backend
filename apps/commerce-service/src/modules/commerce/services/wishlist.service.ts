import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WishlistItem } from '../entities/wishlist-item.entity';
import { WishlistBundleItem } from '../entities/wishlist-bundle-item.entity';

@Injectable()
export class WishlistService {
  constructor(
    @InjectRepository(WishlistItem) private readonly itemRepo: Repository<WishlistItem>,
    @InjectRepository(WishlistBundleItem) private readonly bundleRepo: Repository<WishlistBundleItem>,
  ) {}

  async getWishlist(userId: string) {
    const [items, bundleItems] = await Promise.all([
      this.itemRepo.find({ where: { userId } }),
      this.bundleRepo.find({ where: { userId } }),
    ]);
    return { items, bundleItems };
  }

  async toggleProduct(userId: string, productId: string) {
    const existing = await this.itemRepo.findOne({ where: { userId, productId } });
    if (existing) {
      await this.itemRepo.delete({ userId, productId });
      return { added: false };
    }
    await this.itemRepo.save(this.itemRepo.create({ userId, productId }));
    return { added: true };
  }

  async toggleBundle(userId: string, bundleId: string) {
    const existing = await this.bundleRepo.findOne({ where: { userId, bundleId } });
    if (existing) {
      await this.bundleRepo.delete({ userId, bundleId });
      return { added: false };
    }
    await this.bundleRepo.save(this.bundleRepo.create({ userId, bundleId }));
    return { added: true };
  }
}
