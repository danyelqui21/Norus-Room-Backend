import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Discount, DiscountTarget } from '../entities/discount.entity';
import { Product } from '../entities/product.entity';
import { Bundle } from '../entities/bundle.entity';
import { CreateDiscountDto } from '../dto/create-discount.dto';
import { CustomError } from '@app/common';

/** Compute the post-discount price given a raw price and an optional Discount row. */
export function applyDiscount(price: number, discount: Discount | null | undefined): number {
  if (!discount) return price;
  const v = Number(discount.value);
  if (discount.type === 'percentage') {
    return Number((price * (1 - v / 100)).toFixed(2));
  }
  return Number(Math.max(0, price - v).toFixed(2));
}

@Injectable()
export class DiscountsService {
  constructor(
    @InjectRepository(Discount) private readonly repo: Repository<Discount>,
  ) {}

  /** Returns all discounts currently active (in-vigency + active=true). */
  async findAllActive(): Promise<Discount[]> {
    const now = new Date();
    return this.repo
      .createQueryBuilder('d')
      .where('d.active = true')
      .andWhere('d.startsAt <= :now', { now })
      .andWhere('(d.expiresAt IS NULL OR d.expiresAt > :now)', { now })
      .getMany();
  }

  /** Resolves the best active discount for each product (product-specific wins over category). */
  attachToProducts(products: Product[], activeDiscounts: Discount[]): Product[] {
    return products.map((p) => {
      const discount =
        activeDiscounts.find(
          (d) => d.targetType === DiscountTarget.PRODUCT && d.productId === p.id,
        ) ??
        activeDiscounts.find(
          (d) => d.targetType === DiscountTarget.CATEGORY && d.categoryId === p.categoryId,
        ) ??
        null;
      p.finalPrice = applyDiscount(Number(p.price), discount);
      return p;
    });
  }

  /** Resolves the best active discount for each bundle. */
  attachToBundles(bundles: Bundle[], activeDiscounts: Discount[]): Bundle[] {
    return bundles.map((b) => {
      const discount =
        activeDiscounts.find(
          (d) => d.targetType === DiscountTarget.BUNDLE && d.bundleId === b.id,
        ) ?? null;
      b.finalPrice = applyDiscount(Number(b.price), discount);
      return b;
    });
  }

  // ── Admin CRUD ──────────────────────────────────────────────────────────────

  async findAll(): Promise<Discount[]> {
    return this.repo.find({ order: { startsAt: 'DESC' } });
  }

  async findById(id: string): Promise<Discount> {
    const d = await this.repo.findOneBy({ id });
    if (!d) throw CustomError.notFound('Discount not found');
    return d;
  }

  async create(dto: CreateDiscountDto): Promise<Discount> {
    const discount = this.repo.create({
      ...dto,
      startsAt: new Date(dto.startsAt),
      expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
    });
    return this.repo.save(discount);
  }

  async update(id: string, dto: Partial<CreateDiscountDto>): Promise<Discount> {
    const discount = await this.findById(id);
    Object.assign(discount, {
      ...dto,
      ...(dto.startsAt && { startsAt: new Date(dto.startsAt) }),
      ...(dto.expiresAt !== undefined && {
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
      }),
    });
    return this.repo.save(discount);
  }

  async remove(id: string): Promise<void> {
    await this.findById(id);
    await this.repo.delete(id);
  }
}
