import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { CartService } from '../services/cart.service';
import { JwtAuthGuard } from '@app/common';
import { CurrentUser } from '@app/common';
import { IsUUID, IsInt, Min, IsOptional } from 'class-validator';

class AddToCartDto {
  @IsUUID() productId?: string;
  @IsUUID() bundleId?: string;
  @IsOptional() @IsInt() @Min(1) quantity?: number;
}

class UpdateQtyDto {
  @IsInt() @Min(1) quantity: number;
}

@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  getCart(@CurrentUser('sub') userId: string) {
    return this.cartService.getCart(userId);
  }

  @Post('products/:productId')
  addProduct(
    @CurrentUser('sub') userId: string,
    @Param('productId') productId: string,
    @Body() body: { quantity?: number },
  ) {
    return this.cartService.addProduct(userId, productId, body.quantity ?? 1);
  }

  @Post('bundles/:bundleId')
  addBundle(
    @CurrentUser('sub') userId: string,
    @Param('bundleId') bundleId: string,
    @Body() body: { quantity?: number },
  ) {
    return this.cartService.addBundle(userId, bundleId, body.quantity ?? 1);
  }

  @Patch('products/:productId')
  updateProduct(
    @CurrentUser('sub') userId: string,
    @Param('productId') productId: string,
    @Body() dto: UpdateQtyDto,
  ) {
    return this.cartService.updateProductQty(userId, productId, dto.quantity);
  }

  @Patch('bundles/:bundleId')
  updateBundle(
    @CurrentUser('sub') userId: string,
    @Param('bundleId') bundleId: string,
    @Body() dto: UpdateQtyDto,
  ) {
    return this.cartService.updateBundleQty(userId, bundleId, dto.quantity);
  }

  @Delete('products/:productId')
  removeProduct(@CurrentUser('sub') userId: string, @Param('productId') productId: string) {
    return this.cartService.removeProduct(userId, productId);
  }

  @Delete('bundles/:bundleId')
  removeBundle(@CurrentUser('sub') userId: string, @Param('bundleId') bundleId: string) {
    return this.cartService.removeBundle(userId, bundleId);
  }
}
