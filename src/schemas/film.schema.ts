import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

/** Film document stored in the MongoDB films collection. */
@Schema({ collection: 'films', timestamps: false, versionKey: false })
export class Film {
  @Prop({ required: true, trim: true, maxlength: 200 })
  title!: string;

  @Prop({ required: true, min: 1, max: 2_147_483_647, type: Number })
  durationMinutes!: number;

  @Prop({ required: true, min: 1888, max: 3000, type: Number })
  releaseYear!: number;
}

export type FilmDocument = HydratedDocument<Film>;
export const FilmSchema = SchemaFactory.createForClass(Film);
