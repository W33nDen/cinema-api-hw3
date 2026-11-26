import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { HallsController } from './halls.controller';
import { HallsService } from './halls.service';
import { Hall, HallSchema } from '../schemas/hall.schema';
import { Showing, ShowingSchema } from '../schemas/showing.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Hall.name, schema: HallSchema },
      { name: Showing.name, schema: ShowingSchema },
    ]),
  ],
  controllers: [HallsController],
  providers: [HallsService],
  exports: [HallsService],
})
export class HallsModule {}
