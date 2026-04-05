import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { DistributorsService, CreateDistributorDto } from '../services/distributors.service';
import { AdminJwtGuard } from '@app/common';

@Controller('distributors')
export class DistributorsController {
  constructor(private readonly distributorsService: DistributorsService) {}

  @Get()
  findAll() {
    return this.distributorsService.findAll();
  }

  @Post()
  @UseGuards(AdminJwtGuard)
  create(@Body() dto: CreateDistributorDto) {
    return this.distributorsService.create(dto);
  }

  @Patch(':id')
  @UseGuards(AdminJwtGuard)
  update(@Param('id') id: string, @Body() dto: Partial<CreateDistributorDto>) {
    return this.distributorsService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(AdminJwtGuard)
  remove(@Param('id') id: string) {
    return this.distributorsService.remove(id);
  }
}
