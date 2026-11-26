import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Hall } from '../schemas/hall.schema';
import {
  Showing,
  ShowingBooking,
  ShowingSeat,
} from '../schemas/showing.schema';
import { CreateBookingDto } from './dto/create-booking.dto';
import { Booking, SeatStatus } from './entities/booking.entity';

type LeanBooking = Pick<
  ShowingBooking,
  'seats' | 'totalPrice' | 'createdAt'
> & {
  _id: Types.ObjectId;
};

type LeanShowingBookings = {
  _id: Types.ObjectId;
  bookings?: LeanBooking[];
};

type LeanShowingSeats = {
  seats: ShowingSeat[];
};

type PopulatedHall = Pick<Hall, 'rows' | 'seatsPerRow'>;

type LeanShowingForBooking = {
  hall: PopulatedHall;
  price: number;
};

@Injectable()
export class BookingsService {
  constructor(
    @InjectModel(Showing.name) private readonly showings: Model<Showing>,
  ) {}

  async findAll(): Promise<Booking[]> {
    const rows = (await this.showings
      .find({}, { bookings: 1 })
      .lean()) as unknown as LeanShowingBookings[];
    return rows.flatMap((row) =>
      (row.bookings ?? []).map((booking) => this.view(booking, row._id)),
    );
  }

  async findByShowing(id: string): Promise<Booking[]> {
    const row = (await this.showings
      .findById(id, { bookings: 1 })
      .lean()) as unknown as LeanShowingBookings | null;
    if (!row) throw new NotFoundException('Сеанс не знайдено');
    return (row.bookings ?? []).map((booking) => this.view(booking, row._id));
  }

  async getSeatMap(id: string): Promise<SeatStatus[]> {
    const row = (await this.showings
      .findById(id, { seats: 1 })
      .lean()) as unknown as LeanShowingSeats | null;
    if (!row) throw new NotFoundException('Сеанс не знайдено');
    return row.seats.map((seat) => ({
      row: seat.row,
      seat: seat.seat,
      isBooked: !!seat.bookingId,
    }));
  }

  async create(showingId: string, dto: CreateBookingDto): Promise<Booking> {
    const dup = new Set(dto.seats.map((seat) => `${seat.row}:${seat.seat}`));
    if (dup.size !== dto.seats.length)
      throw new BadRequestException('Місце повторюється');
    const current = (await this.showings
      .findById(showingId, { hall: 1, price: 1 })
      .populate('hall', 'rows seatsPerRow')
      .lean()) as unknown as LeanShowingForBooking | null;
    if (!current) throw new NotFoundException('Сеанс не знайдено');
    const { hall } = current;
    if (
      dto.seats.some(
        (seat) => seat.row > hall.rows || seat.seat > hall.seatsPerRow,
      )
    )
      throw new BadRequestException('Місце відсутнє в залі');
    const totalPrice = current.price * dto.seats.length;
    if (!Number.isSafeInteger(totalPrice))
      throw new BadRequestException('Некоректна загальна сума');
    const bookingId = new Types.ObjectId();
    const createdAt = new Date();
    const result = await this.showings.updateOne(
      {
        _id: new Types.ObjectId(showingId),
        $and: dto.seats.map((seat) => ({
          seats: {
            $elemMatch: { row: seat.row, seat: seat.seat, bookingId: null },
          },
        })),
      },
      {
        $set: { 'seats.$[target].bookingId': bookingId },
        $push: {
          bookings: { _id: bookingId, seats: dto.seats, totalPrice, createdAt },
        },
      },
      {
        arrayFilters: [
          {
            $or: dto.seats.map((seat) => ({
              'target.row': seat.row,
              'target.seat': seat.seat,
              'target.bookingId': null,
            })),
          },
        ],
      },
    );
    if (result.matchedCount !== 1)
      throw new ConflictException('Одне або кілька місць уже заброньовані');
    return {
      id: String(bookingId),
      showingId,
      seats: dto.seats,
      totalPrice,
      createdAt: createdAt.toISOString(),
    };
  }

  async remove(id: string): Promise<void> {
    const result = await this.showings.updateOne(
      { 'bookings._id': new Types.ObjectId(id) },
      {
        $set: { 'seats.$[seat].bookingId': null },
        $pull: { bookings: { _id: new Types.ObjectId(id) } },
      },
      { arrayFilters: [{ 'seat.bookingId': new Types.ObjectId(id) }] },
    );
    if (result.matchedCount !== 1)
      throw new NotFoundException('Бронювання не знайдено');
  }

  private view(booking: LeanBooking, showing: Types.ObjectId): Booking {
    return {
      id: String(booking._id),
      showingId: String(showing),
      seats: booking.seats.map((seat) => ({ row: seat.row, seat: seat.seat })),
      totalPrice: booking.totalPrice,
      createdAt: booking.createdAt.toISOString(),
    };
  }
}
