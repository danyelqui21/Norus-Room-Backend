import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CartItem } from '../entities/cart-item.entity';
import { CartBundleItem } from '../entities/cart-bundle-item.entity';
import { CustomError } from '@app/common';

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(CartItem) private readonly itemRepo: Repository<CartItem>,
    @InjectRepository(CartBundleItem) private readonly bundleRepo: Repository<CartBundleItem>,
  ) {}

  async getCart(userId: string) {
    const [items, bundleItems] = await Promise.all([
      this.itemRepo.find({ where: { userId } }),
      this.bundleRepo.find({ where: { userId } }),
    ]);
    return { items, bundleItems };
  }

  async addProduct(userId: string, productId: string, quantity = 1) {
    const existing = await this.itemRepo.findOne({ where: { userId, productId } });
    if (existing) {
      existing.quantity += quantity;
      return this.itemRepo.save(existing);
    }
    return this.itemRepo.save(this.itemRepo.create({ userId, productId, quantity }));
  }

  async addBundle(userId: string, bundleId: string, quantity = 1) {
    const existing = await this.bundleRepo.findOne({ where: { userId, bundleId } });
    if (existing) {
      existing.quantity += quantity;
      return this.bundleRepo.save(existing);
    }
    return this.bundleRepo.save(this.bundleRepo.create({ userId, bundleId, quantity }));
  }

  async updateProductQty(userId: string, productId: string, quantity: number) {
    if (quantity < 1) throw CustomError.badRequest('Quantity must be at least 1');
    const item = await this.itemRepo.findOne({ where: { userId, productId } });
    if (!item) throw CustomError.notFound('Cart item not found');
    item.quantity = quantity;
    return this.itemRepo.save(item);
  }

  async updateBundleQty(userId: string, bundleId: string, quantity: number) {
    if (quantity < 1) throw CustomError.badRequest('Quantity must be at least 1');
    const item = await this.bundleRepo.findOne({ where: { userId, bundleId } });
    if (!item) throw CustomError.notFound('Cart item not found');
    item.quantity = quantity;
    return this.bundleRepo.save(item);
  }

  async removeProduct(userId: string, productId: string) {
    await this.itemRepo.delete({ userId, productId });
  }

  async removeBundle(userId: string, bundleId: string) {
    await this.bundleRepo.delete({ userId, bundleId });
  }

  async clearCart(userId: string) {
    await Promise.all([
      this.itemRepo.delete({ userId }),
      this.bundleRepo.delete({ userId }),
    ]);
  }
}
