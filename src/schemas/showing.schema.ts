import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { Film } from './film.schema';
import { Hall } from './hall.schema';

/** A seat embedded in a showing; bookingId is null until reserved. */
@Schema({ _id: false, versionKey: false })
export class ShowingSeat {
  @Prop({ required: true, min: 1, type: Number }) row!: number;
  @Prop({ required: true, min: 1, type: Number }) seat!: number;
  @Prop({ type: Types.ObjectId, default: null })
  bookingId!: Types.ObjectId | null;
}
export const ShowingSeatSchema = SchemaFactory.createForClass(ShowingSeat);

/** A seat entry stored inside an embedded booking snapshot. */
@Schema({ _id: false, versionKey: false })
export class ShowingBookingSeat {
  @Prop({ required: true, min: 1, type: Number }) row!: number;
  @Prop({ required: true, min: 1, type: Number }) seat!: number;
}
export const ShowingBookingSeatSchema =
  SchemaFactory.createForClass(ShowingBookingSeat);

/** A booking snapshot embedded in its showing. */
@Schema({ _id: true, versionKey: false })
export class ShowingBooking {
  _id!: Types.ObjectId;
  @Prop({ type: [ShowingBookingSeatSchema], required: true })
  seats!: ShowingBookingSeat[];
  @Prop({ required: true, min: 1, type: Number }) totalPrice!: number;
  @Prop({ required: true, default: Date.now, type: Date }) createdAt!: Date;
}
export const ShowingBookingSchema =
  SchemaFactory.createForClass(ShowingBooking);

/** Showing document with references and embedded seat/booking state. */
@Schema({ collection: 'showings', timestamps: false, versionKey: false })
export class Showing {
  @Prop({ required: true, type: Types.ObjectId, ref: Film.name, index: true })
  film!: Types.ObjectId;
  @Prop({ required: true, type: Types.ObjectId, ref: Hall.name, index: true })
  hall!: Types.ObjectId;
  @Prop({ required: true, type: Date, index: true }) startsAt!: Date;
  @Prop({ required: true, min: 1, max: 2_147_483_647, type: Number })
  price!: number;
  @Prop({ type: [ShowingSeatSchema], default: [] }) seats!: ShowingSeat[];
  @Prop({ type: [ShowingBookingSchema], default: [] })
  bookings!: ShowingBooking[];
}

export type ShowingDocument = HydratedDocument<Showing>;
export const ShowingSchema = SchemaFactory.createForClass(Showing);
