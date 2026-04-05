import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { ProductsController } from './controllers/products.controller';
import { BundlesController } from './controllers/bundles.controller';
import { CategoriesController } from './controllers/categories.controller';
import { DistributorsController } from './controllers/distributors.controller';
import { ReviewsController } from './controllers/reviews.controller';
import { DiscountsController } from './controllers/discounts.controller';
import { ProductsService } from './services/products.service';
import { BundlesService } from './services/bundles.service';
import { CategoriesService } from './services/categories.service';
import { DistributorsService } from './services/distributors.service';
import { ReviewsService } from './services/reviews.service';
import { DiscountsService } from './services/discounts.service';
import { Product } from './entities/product.entity';
import { Bundle } from './entities/bundle.entity';
import { BundleProduct } from './entities/bundle-product.entity';
import { Distributor } from './entities/distributor.entity';
import { Filter } from './entities/filter.entity';
import { Review } from './entities/review.entity';
import { ProductAudit } from './entities/product-audit.entity';
import { BundleAudit } from './entities/bundle-audit.entity';
import { Discount } from './entities/discount.entity';
import { CatalogEventsHandler } from './events/catalog-events.handler';
import { Category, CategorySchema } from './schemas/category.schema';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Product, Bundle, BundleProduct,
      Distributor, Filter, Review, ProductAudit, BundleAudit, Discount,
    ]),
    MongooseModule.forFeature([{ name: Category.name, schema: CategorySchema }]),
    JwtModule.register({}),
  ],
  controllers: [
    ProductsController, BundlesController, CategoriesController,
    DistributorsController, ReviewsController, DiscountsController,
    CatalogEventsHandler,
  ],
  providers: [
    ProductsService, BundlesService, CategoriesService,
    DistributorsService, ReviewsService, DiscountsService,
  ],
  exports: [ProductsService, BundlesService, CategoriesService, DiscountsService],
})
export class CatalogModule {}
