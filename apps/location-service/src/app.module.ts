import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from '@app/database';
import { LocationsModule } from './modules/locations/locations.module';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule, LocationsModule],
})
export class AppModule {}
