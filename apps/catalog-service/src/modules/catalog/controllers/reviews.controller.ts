import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { ReviewsService, CreateReviewDto } from '../services/reviews.service';
import { JwtAuthGuard } from '@app/common';
import { CurrentUser } from '@app/common';

@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get('product/:productId')
  findByProduct(@Param('productId') productId: string) {
    return this.reviewsService.findByProduct(productId);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  create(
    @Body() dto: CreateReviewDto,
    @CurrentUser('sub') userId: string,
    @CurrentUser('name') name: string,
  ) {
    return this.reviewsService.create(dto, userId, name);
  }
}
