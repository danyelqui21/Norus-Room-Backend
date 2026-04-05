import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Review } from '../entities/review.entity';
import { Product } from '../entities/product.entity';
import { CustomError } from '@app/common';
import { IsString, IsNumber, Min, Max, IsUUID } from 'class-validator';

export class CreateReviewDto {
  @IsUUID() productId: string;
  @IsString() body: string;
  @IsNumber() @Min(0) @Max(5) rating: number;
}

@Injectable()
export class ReviewsService {
  constructor(
    @InjectRepository(Review) private readonly repo: Repository<Review>,
    @InjectRepository(Product) private readonly productRepo: Repository<Product>,
  ) {}

  async create(dto: CreateReviewDto, userId: string, authorName: string): Promise<Review> {
    const product = await this.productRepo.findOne({ where: { id: dto.productId } });
    if (!product) throw CustomError.notFound('Product not found');

    const review = await this.repo.save(
      this.repo.create({ ...dto, userId, authorName }),
    );

    const allReviews = await this.repo.find({ where: { productId: dto.productId } });
    const avg = allReviews.reduce((sum, r) => sum + Number(r.rating), 0) / allReviews.length;
    product.ratingAvg = Math.round(avg * 100) / 100;
    await this.productRepo.save(product);

    return review;
  }

  findByProduct(productId: string) {
    return this.repo.find({
      where: { productId },
      order: { createdAt: 'DESC' },
    });
  }
}
