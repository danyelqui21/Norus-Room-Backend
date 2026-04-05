import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../entities/product.entity';
import { ProductAudit } from '../entities/product-audit.entity';
import { CreateProductDto } from '../dto/create-product.dto';
import { ProductQueryDto } from '../dto/product-query.dto';
import { DiscountsService } from './discounts.service';
import { CategoriesService } from './categories.service';
import { CustomError } from '@app/common';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product) private readonly repo: Repository<Product>,
    @InjectRepository(ProductAudit) private readonly auditRepo: Repository<ProductAudit>,
    private readonly discountsService: DiscountsService,
    private readonly categoriesService: CategoriesService,
  ) {}

  private async attachCategories(products: Product[]): Promise<Product[]> {
    const ids = [...new Set(products.map((p) => p.categoryId).filter(Boolean))] as string[];
    const catMap = await this.categoriesService.findManyByIds(ids);
    products.forEach((p) => {
      if (p.categoryId) p.category = catMap.get(p.categoryId) ?? null;
    });
    return products;
  }

  async findAll(query: ProductQueryDto) {
    const { search, categoryId, minPrice, maxPrice, tags, page = 1, limit = 20, sortBy } = query;

    const qb = this.repo.createQueryBuilder('p')
      .leftJoinAndSelect('p.distributor', 'distributor')
      .where('p.status = :status', { status: true });

    if (search) {
      qb.andWhere('(LOWER(p.name) LIKE :search OR LOWER(p.description) LIKE :search)', {
        search: `%${search.toLowerCase()}%`,
      });
    }

    if (categoryId) {
      // Include the category itself AND all descendants
      const descendantIds = await this.categoriesService.findDescendantIds(categoryId);
      if (descendantIds.length) {
        qb.andWhere('p.categoryId IN (:...categoryIds)', { categoryIds: descendantIds });
      } else {
        qb.andWhere('p.categoryId = :categoryId', { categoryId });
      }
    }

    if (minPrice !== undefined) qb.andWhere('p.price >= :minPrice', { minPrice });
    if (maxPrice !== undefined) qb.andWhere('p.price <= :maxPrice', { maxPrice });

    if (tags) {
      tags.split(',').map((t) => t.trim()).forEach((tag, i) => {
        qb.andWhere(`p.filterTags LIKE :tag${i}`, { [`tag${i}`]: `%${tag}%` });
      });
    }

    switch (sortBy) {
      case 'price_asc':  qb.orderBy('p.price', 'ASC'); break;
      case 'price_desc': qb.orderBy('p.price', 'DESC'); break;
      case 'popular':    qb.orderBy('p.salesCount', 'DESC'); break;
      default:           qb.orderBy('p.addedAt', 'DESC');
    }

    const [raw, total] = await qb.skip((page - 1) * limit).take(limit).getManyAndCount();
    const withCategories = await this.attachCategories(raw);
    const activeDiscounts = await this.discountsService.findAllActive();
    const products = this.discountsService.attachToProducts(withCategories, activeDiscounts);

    return { products, total, page, limit };
  }

  async findFeatured() {
    const base = { status: true };
    const relations = ['distributor'];

    const [newest, bestRated, bestSellers] = await Promise.all([
      this.repo.find({ where: base, relations, order: { addedAt: 'DESC' }, take: 8 }),
      this.repo.find({ where: base, relations, order: { ratingAvg: 'DESC' }, take: 8 }),
      this.repo.find({ where: base, relations, order: { salesCount: 'DESC' }, take: 8 }),
    ]);

    const allProducts = [...newest, ...bestRated, ...bestSellers];
    await this.attachCategories(allProducts);
    const activeDiscounts = await this.discountsService.findAllActive();

    return {
      newest: this.discountsService.attachToProducts(newest, activeDiscounts),
      bestRated: this.discountsService.attachToProducts(bestRated, activeDiscounts),
      bestSellers: this.discountsService.attachToProducts(bestSellers, activeDiscounts),
    };
  }

  async findById(id: string): Promise<Product> {
    const product = await this.repo.findOne({
      where: { id },
      relations: ['distributor', 'reviews'],
    });
    if (!product) throw CustomError.notFound('Product not found');
    await this.attachCategories([product]);
    const activeDiscounts = await this.discountsService.findAllActive();
    return this.discountsService.attachToProducts([product], activeDiscounts)[0];
  }

  async create(dto: CreateProductDto, employeeUsername: string): Promise<Product> {
    const product = this.repo.create(dto as any);
    const saved = await this.repo.save(product);
    await this.writeAudit(saved.id, 'created', employeeUsername, saved);
    return saved;
  }

  async update(id: string, dto: Partial<CreateProductDto>, employeeUsername: string): Promise<Product> {
    const product = await this.repo.findOneBy({ id });
    if (!product) throw CustomError.notFound('Product not found');
    Object.assign(product, dto);
    const saved = await this.repo.save(product);
    await this.writeAudit(id, 'updated', employeeUsername, saved);
    return saved;
  }

  async addImage(id: string, imageUrl: string): Promise<Product> {
    const product = await this.repo.findOneBy({ id });
    if (!product) throw CustomError.notFound('Product not found');
    const isFirst = product.images.length === 0;
    product.images = [
      ...product.images,
      { url: imageUrl, isMain: isFirst, sortOrder: product.images.length },
    ];
    return this.repo.save(product);
  }

  async removeImage(id: string, imageUrl: string): Promise<Product> {
    const product = await this.repo.findOneBy({ id });
    if (!product) throw CustomError.notFound('Product not found');
    product.images = product.images
      .filter((img) => img.url !== imageUrl)
      .map((img, i) => ({ ...img, sortOrder: i }));
    if (product.images.length > 0 && !product.images.some((img) => img.isMain)) {
      product.images[0].isMain = true;
    }
    return this.repo.save(product);
  }

  async setMainImage(id: string, imageUrl: string): Promise<Product> {
    const product = await this.repo.findOneBy({ id });
    if (!product) throw CustomError.notFound('Product not found');
    product.images = product.images.map((img) => ({ ...img, isMain: img.url === imageUrl }));
    return this.repo.save(product);
  }

  async remove(id: string, employeeUsername: string): Promise<void> {
    const product = await this.repo.findOneBy({ id });
    if (!product) throw CustomError.notFound('Product not found');
    product.status = false;
    const saved = await this.repo.save(product);
    await this.writeAudit(id, 'deleted', employeeUsername, saved);
  }

  async decrementStock(id: string, qty: number): Promise<void> {
    await this.repo.decrement({ id }, 'stock', qty);
  }

  async incrementStock(id: string, qty: number): Promise<void> {
    await this.repo.increment({ id }, 'stock', qty);
  }

  private async writeAudit(productId: string, action: string, employeeUsername: string, snapshot: any) {
    await this.auditRepo.save(
      this.auditRepo.create({ productId, action, employeeUsername, snapshot }),
    );
  }
}
