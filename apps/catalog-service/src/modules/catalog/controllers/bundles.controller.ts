import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, UseGuards,
} from '@nestjs/common';
import { BundlesService, CreateBundleDto } from '../services/bundles.service';
import { AdminJwtGuard } from '@app/common';
import { CurrentUser } from '@app/common';

@Controller('bundles')
export class BundlesController {
  constructor(private readonly bundlesService: BundlesService) {}

  @Get()
  findAll(@Query('page') page = 1, @Query('limit') limit = 20) {
    return this.bundlesService.findAll(+page, +limit);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.bundlesService.findById(id);
  }

  @Post()
  @UseGuards(AdminJwtGuard)
  create(@Body() dto: CreateBundleDto, @CurrentUser('name') name: string) {
    return this.bundlesService.create(dto, name);
  }

  @Patch(':id')
  @UseGuards(AdminJwtGuard)
  update(
    @Param('id') id: string,
    @Body() dto: Partial<CreateBundleDto>,
    @CurrentUser('name') name: string,
  ) {
    return this.bundlesService.update(id, dto, name);
  }

  @Delete(':id')
  @UseGuards(AdminJwtGuard)
  remove(@Param('id') id: string, @CurrentUser('name') name: string) {
    return this.bundlesService.remove(id, name);
  }
}
