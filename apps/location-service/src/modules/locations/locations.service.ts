import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { State } from './entities/state.entity';
import { Municipality } from './entities/municipality.entity';

@Injectable()
export class LocationsService {
  constructor(
    @InjectRepository(State) private readonly stateRepo: Repository<State>,
    @InjectRepository(Municipality) private readonly municipalityRepo: Repository<Municipality>,
  ) {}

  findAllStates() {
    return this.stateRepo.find({ where: { available: true }, order: { name: 'ASC' } });
  }

  findMunicipalitiesByState(stateId: string) {
    return this.municipalityRepo.find({
      where: { stateId, available: true },
      order: { name: 'ASC' },
    });
  }

  findAllMunicipalities() {
    return this.municipalityRepo.find({
      where: { available: true },
      relations: ['state'],
      order: { name: 'ASC' },
    });
  }
}
