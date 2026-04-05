import { Controller, Get, Post, Delete, Param, UseGuards } from '@nestjs/common';
import { WishlistService } from '../services/wishlist.service';
import { JwtAuthGuard } from '@app/common';
import { CurrentUser } from '@app/common';

@Controller('wishlist')
@UseGuards(JwtAuthGuard)
export class WishlistController {
  constructor(private readonly wishlistService: WishlistService) {}

  @Get()
  getWishlist(@CurrentUser('sub') userId: string) {
    return this.wishlistService.getWishlist(userId);
  }

  @Post('products/:productId')
  toggleProduct(@CurrentUser('sub') userId: string, @Param('productId') productId: string) {
    return this.wishlistService.toggleProduct(userId, productId);
  }

  @Post('bundles/:bundleId')
  toggleBundle(@CurrentUser('sub') userId: string, @Param('bundleId') bundleId: string) {
    return this.wishlistService.toggleBundle(userId, bundleId);
  }
}
