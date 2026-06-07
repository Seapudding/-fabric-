import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IssuedTicket } from './issued-ticket.entity';
import { RatingsService } from './ratings.service';
import { RatingsController } from './ratings.controller';
import { DevicesModule } from '../devices/devices.module';
import { FabricModule } from '../fabric/fabric.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([IssuedTicket]),
    DevicesModule,
    FabricModule,
  ],
  providers: [RatingsService],
  controllers: [RatingsController],
  exports: [RatingsService],
})
export class RatingsModule {}
