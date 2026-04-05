import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, UseGuards, UseInterceptors, UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { ProductsService } from '../services/products.service';
import { CreateProductDto } from '../dto/create-product.dto';
import { ProductQueryDto } from '../dto/product-query.dto';
import { AdminJwtGuard } from '@app/common';
import { CurrentUser } from '@app/common';

const imageUploadInterceptor = FileInterceptor('file', {
  storage: diskStorage({
    destination: (_req, _file, cb) => cb(null, join(process.cwd(), 'uploads', 'products')),
    filename: (_req, file, cb) => {
      const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
      cb(null, `${unique}${extname(file.originalname)}`);
    },
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) return cb(new Error('Only image files allowed'), false);
    cb(null, true);
  },
});

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  findAll(@Query() query: ProductQueryDto) {
    return this.productsService.findAll(query);
  }

  @Get('featured')
  findFeatured() {
    return this.productsService.findFeatured();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.productsService.findById(id);
  }

  @Post()
  @UseGuards(AdminJwtGuard)
  create(@Body() dto: CreateProductDto, @CurrentUser('name') name: string) {
    return this.productsService.create(dto, name);
  }

  @Patch(':id')
  @UseGuards(AdminJwtGuard)
  update(
    @Param('id') id: string,
    @Body() dto: Partial<CreateProductDto>,
    @CurrentUser('name') name: string,
  ) {
    return this.productsService.update(id, dto, name);
  }

  @Post(':id/images')
  @UseGuards(AdminJwtGuard)
  @UseInterceptors(imageUploadInterceptor)
  async uploadImage(@Param('id') id: string, @UploadedFile() file: Express.Multer.File) {
    return this.productsService.addImage(id, `/uploads/products/${file.filename}`);
  }

  @Delete(':id/images')
  @UseGuards(AdminJwtGuard)
  removeImage(@Param('id') id: string, @Body('url') url: string) {
    return this.productsService.removeImage(id, url);
  }

  @Patch(':id/images/main')
  @UseGuards(AdminJwtGuard)
  setMainImage(@Param('id') id: string, @Body('url') url: string) {
    return this.productsService.setMainImage(id, url);
  }

  @Delete(':id')
  @UseGuards(AdminJwtGuard)
  remove(@Param('id') id: string, @CurrentUser('name') name: string) {
    return this.productsService.remove(id, name);
  }
}
