import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, UseGuards, UseInterceptors, UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { CategoriesService } from '../services/categories.service';
import { AdminJwtGuard } from '@app/common';
import { IsString, IsOptional, MaxLength, IsBoolean, IsNumber } from 'class-validator';
import { Transform } from 'class-transformer';

class CreateCategoryDto {
  @IsString() @MaxLength(150) name: string;
  @IsOptional() @IsString() parentId?: string | null;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsNumber() sortOrder?: number;
}

class UpdateCategoryDto {
  @IsOptional() @IsString() @MaxLength(150) name?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @Transform(({ value }) => value === 'true' || value === true) @IsBoolean() status?: boolean;
  @IsOptional() @IsNumber() sortOrder?: number;
}

@Controller('categories')
export class CategoriesController {
  constructor(private readonly svc: CategoriesService) {}

  /** Flat list — used for dropdowns / product filters */
  @Get()
  findAll() {
    return this.svc.findAll();
  }

  /** Nested tree — used for navigation menus */
  @Get('tree')
  findTree() {
    return this.svc.findTree();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.svc.findById(id);
  }

  @Post()
  @UseGuards(AdminJwtGuard)
  create(@Body() dto: CreateCategoryDto) {
    return this.svc.create(dto);
  }

  @Patch(':id')
  @UseGuards(AdminJwtGuard)
  update(@Param('id') id: string, @Body() dto: UpdateCategoryDto) {
    return this.svc.update(id, dto);
  }

  /** Upload / replace category image */
  @Post(':id/image')
  @UseGuards(AdminJwtGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: join(process.cwd(), 'uploads', 'categories'),
        filename: (_req, file, cb) => {
          const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
          cb(null, `${unique}${extname(file.originalname)}`);
        },
      }),
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) return cb(new Error('Only image files allowed'), false);
        cb(null, true);
      },
    }),
  )
  async uploadImage(@Param('id') id: string, @UploadedFile() file: Express.Multer.File) {
    return this.svc.update(id, { image: `/uploads/categories/${file.filename}` });
  }

  @Delete(':id')
  @UseGuards(AdminJwtGuard)
  remove(@Param('id') id: string) {
    return this.svc.remove(id);
  }
}
