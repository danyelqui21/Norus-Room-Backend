import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Bundle } from '../entities/bundle.entity';
import { BundleProduct } from '../entities/bundle-product.entity';
import { BundleAudit } from '../entities/bundle-audit.entity';
import { DiscountsService } from './discounts.service';
import { CustomError } from '@app/common';

export class CreateBundleDto {
  name: string;
  imageUrl?: string;
  price: number;
  description?: string;
  filterTags?: string[];
  productIds: string[];
}

@Injectable()
export class BundlesService {
  constructor(
    @InjectRepository(Bundle) private readonly repo: Repository<Bundle>,
    @InjectRepository(BundleProduct) private readonly bpRepo: Repository<BundleProduct>,
    @InjectRepository(BundleAudit) private readonly auditRepo: Repository<BundleAudit>,
    private readonly discountsService: DiscountsService,
  ) {}

  async findAll(page = 1, limit = 20) {
    const [raw, total] = await this.repo.findAndCount({
      where: { status: true },
      relations: ['bundleProducts', 'bundleProducts.product'],
      skip: (page - 1) * limit,
      take: limit,
      order: { addedAt: 'DESC' },
    });

    const activeDiscounts = await this.discountsService.findAllActive();
    const bundles = this.discountsService.attachToBundles(raw, activeDiscounts);

    return { bundles, total, page, limit };
  }

  async findById(id: string): Promise<Bundle> {
    const bundle = await this.repo.findOne({
      where: { id },
      relations: ['bundleProducts', 'bundleProducts.product', 'bundleProducts.product.category'],
    });
    if (!bundle) throw CustomError.notFound('Bundle not found');

    const activeDiscounts = await this.discountsService.findAllActive();
    return this.discountsService.attachToBundles([bundle], activeDiscounts)[0];
  }

  async create(dto: CreateBundleDto, employeeUsername: string): Promise<Bundle> {
    const { productIds, ...bundleData } = dto;
    const bundle = await this.repo.save(this.repo.create(bundleData));

    if (productIds?.length) {
      const bps = productIds.map((productId) =>
        this.bpRepo.create({ bundleId: bundle.id, productId }),
      );
      await this.bpRepo.save(bps);
    }

    await this.writeAudit(bundle.id, 'created', employeeUsername, bundle);
    return this.findById(bundle.id);
  }

  async update(id: string, dto: Partial<CreateBundleDto>, employeeUsername: string): Promise<Bundle> {
    const bundle = await this.repo.findOneBy({ id });
    if (!bundle) throw CustomError.notFound('Bundle not found');
    const { productIds, ...bundleData } = dto;
    Object.assign(bundle, bundleData);
    const saved = await this.repo.save(bundle);

    if (productIds) {
      await this.bpRepo.delete({ bundleId: id });
      const bps = productIds.map((productId) =>
        this.bpRepo.create({ bundleId: id, productId }),
      );
      await this.bpRepo.save(bps);
    }

    await this.writeAudit(id, 'updated', employeeUsername, saved);
    return this.findById(id);
  }

  async remove(id: string, employeeUsername: string): Promise<void> {
    const bundle = await this.repo.findOneBy({ id });
    if (!bundle) throw CustomError.notFound('Bundle not found');
    bundle.status = false;
    const saved = await this.repo.save(bundle);
    await this.writeAudit(id, 'deleted', employeeUsername, saved);
  }

  private async writeAudit(bundleId: string, action: string, employeeUsername: string, snapshot: any) {
    await this.auditRepo.save(
      this.auditRepo.create({ bundleId, action, employeeUsername, snapshot }),
    );
  }
}
