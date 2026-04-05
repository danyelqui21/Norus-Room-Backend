import { Controller, Get, Param } from '@nestjs/common';
import { LocationsService } from './locations.service';

@Controller('locations')
export class LocationsController {
  constructor(private readonly locationsService: LocationsService) {}

  @Get('states')
  findStates() {
    return this.locationsService.findAllStates();
  }

  @Get('states/:stateId/municipalities')
  findMunicipalities(@Param('stateId') stateId: string) {
    return this.locationsService.findMunicipalitiesByState(stateId);
  }
}
