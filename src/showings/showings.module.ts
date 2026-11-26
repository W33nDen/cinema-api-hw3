import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FilmsModule } from '../films/films.module';
import { HallsModule } from '../halls/halls.module';
import { Film, FilmSchema } from '../schemas/film.schema';
import { Hall, HallSchema } from '../schemas/hall.schema';
import { Showing, ShowingSchema } from '../schemas/showing.schema';
import { ShowingsController } from './showings.controller';
import { ShowingsService } from './showings.service';
@Module({
  imports: [
    FilmsModule,
    HallsModule,
    MongooseModule.forFeature([
      { name: Film.name, schema: FilmSchema },
      { name: Hall.name, schema: HallSchema },
      { name: Showing.name, schema: ShowingSchema },
    ]),
  ],
  controllers: [ShowingsController],
  providers: [ShowingsService],
  exports: [ShowingsService],
})
export class ShowingsModule {}
