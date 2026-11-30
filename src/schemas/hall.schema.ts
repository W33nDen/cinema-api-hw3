import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

/** Auditorium document stored in the MongoDB halls collection. */
@Schema({ collection: 'halls', timestamps: false, versionKey: false })
export class Hall {
  @Prop({ required: true, trim: true, maxlength: 100, unique: true })
  name!: string;

  @Prop({ required: true, min: 1, max: 1000, type: Number })
  rows!: number;

  @Prop({ required: true, min: 1, max: 1000, type: Number })
  seatsPerRow!: number;
}

export type HallDocument = HydratedDocument<Hall>;
export const HallSchema = SchemaFactory.createForClass(Hall);
