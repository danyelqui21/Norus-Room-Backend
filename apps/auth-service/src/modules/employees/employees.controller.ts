import { Controller, Get, Post, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { EmployeesService } from './employees.service';
import { CreateStaffDto } from './dto/create-employee.dto';
import { AdminJwtGuard } from '@app/common';
import { AdminOnly } from '@app/common';
import { RolesGuard } from '@app/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

@Controller('admin/staff')
@UseGuards(AdminJwtGuard, RolesGuard)
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Get()
  @AdminOnly()
  findAll(@Query('page') page = 1, @Query('limit') limit = 20) {
    return this.employeesService.findAll(+page, +limit);
  }

  @Post()
  @AdminOnly()
  create(@Body() dto: CreateStaffDto) {
    return this.employeesService.create(dto);
  }

  @Delete(':id')
  @AdminOnly()
  deactivate(@Param('id') id: string) {
    return this.employeesService.deactivate(id);
  }
}
