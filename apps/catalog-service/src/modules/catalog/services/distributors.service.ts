import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Distributor } from '../entities/distributor.entity';
import { CustomError } from '@app/common';

export class CreateDistributorDto {
  name: string;
  phone?: string;
  address?: string;
}

@Injectable()
export class DistributorsService {
  constructor(
    @InjectRepository(Distributor) private readonly repo: Repository<Distributor>,
  ) {}

  findAll() {
    return this.repo.find({ order: { name: 'ASC' } });
  }

  async findById(id: string): Promise<Distributor> {
    const d = await this.repo.findOne({ where: { id } });
    if (!d) throw CustomError.notFound('Distributor not found');
    return d;
  }

  async create(dto: CreateDistributorDto): Promise<Distributor> {
    return this.repo.save(this.repo.create(dto));
  }

  async update(id: string, dto: Partial<CreateDistributorDto>): Promise<Distributor> {
    const d = await this.findById(id);
    Object.assign(d, dto);
    return this.repo.save(d);
  }

  async remove(id: string): Promise<void> {
    const d = await this.findById(id);
    await this.repo.delete(d.id);
  }
}
