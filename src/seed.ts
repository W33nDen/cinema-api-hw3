import { INestApplicationContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AppModule } from './app.module';
import { Film } from './schemas/film.schema';
import { Hall } from './schemas/hall.schema';
import { Showing } from './schemas/showing.schema';

type FilmDocument = Film & { _id: Types.ObjectId };
type HallDocument = Hall & { _id: Types.ObjectId };

type SeedSeat = { row: number; seat: number; bookingId: Types.ObjectId | null };
type SeedBooking = {
  _id: Types.ObjectId;
  seats: Array<{ row: number; seat: number }>;
  totalPrice: number;
  createdAt: Date;
};

type SeedShowing = Showing & {
  _id: Types.ObjectId;
  film: Types.ObjectId;
  hall: Types.ObjectId;
  startsAt: Date;
  price: number;
  seats: SeedSeat[];
  bookings: SeedBooking[];
};

const ids = {
  filmMatrix: new Types.ObjectId('65f000000000000000000001'),
  filmSpiritedAway: new Types.ObjectId('65f000000000000000000002'),
  hallRed: new Types.ObjectId('65f000000000000000000011'),
  hallBlue: new Types.ObjectId('65f000000000000000000012'),
  showingMatrixRed: new Types.ObjectId('65f000000000000000000021'),
  showingSpiritedBlue: new Types.ObjectId('65f000000000000000000022'),
  showingMatrixBlue: new Types.ObjectId('65f000000000000000000023'),
  showingSpiritedRed: new Types.ObjectId('65f000000000000000000024'),
  booking: new Types.ObjectId('65f000000000000000000031'),
};

function seats(rows: number, seatsPerRow: number): SeedSeat[] {
  return Array.from({ length: rows }, (_, rowIndex) =>
    Array.from({ length: seatsPerRow }, (_, seatIndex) => ({
      row: rowIndex + 1,
      seat: seatIndex + 1,
      bookingId: null,
    })),
  ).flat();
}

async function seed(): Promise<void> {
  const app: INestApplicationContext =
    await NestFactory.createApplicationContext(AppModule, {
      logger: ['error', 'warn'],
    });

  try {
    const films = app.get<Model<FilmDocument>>(getModelToken(Film.name));
    const halls = app.get<Model<HallDocument>>(getModelToken(Hall.name));
    const showings = app.get<Model<SeedShowing>>(getModelToken(Showing.name));

    await films.updateOne(
      { _id: ids.filmMatrix },
      {
        $setOnInsert: {
          _id: ids.filmMatrix,
          title: 'The Matrix',
          durationMinutes: 136,
          releaseYear: 1999,
        },
      },
      { upsert: true },
    );
    await films.updateOne(
      { _id: ids.filmSpiritedAway },
      {
        $setOnInsert: {
          _id: ids.filmSpiritedAway,
          title: 'Spirited Away',
          durationMinutes: 125,
          releaseYear: 2001,
        },
      },
      { upsert: true },
    );

    await halls.updateOne(
      { _id: ids.hallRed },
      {
        $setOnInsert: {
          _id: ids.hallRed,
          name: 'Red Hall',
          nameNormalized: 'red hall',
          rows: 5,
          seatsPerRow: 8,
        },
      },
      { upsert: true },
    );
    await halls.updateOne(
      { _id: ids.hallBlue },
      {
        $setOnInsert: {
          _id: ids.hallBlue,
          name: 'Blue Hall',
          nameNormalized: 'blue hall',
          rows: 4,
          seatsPerRow: 6,
        },
      },
      { upsert: true },
    );

    const showingSeeds: Array<{
      id: Types.ObjectId;
      film: Types.ObjectId;
      hall: Types.ObjectId;
      startsAt: string;
      price: number;
      rows: number;
      seatsPerRow: number;
    }> = [
      {
        id: ids.showingMatrixRed,
        film: ids.filmMatrix,
        hall: ids.hallRed,
        startsAt: '2035-01-02T18:00:00.000Z',
        price: 12000,
        rows: 5,
        seatsPerRow: 8,
      },
      {
        id: ids.showingSpiritedBlue,
        film: ids.filmSpiritedAway,
        hall: ids.hallBlue,
        startsAt: '2035-01-03T19:30:00.000Z',
        price: 14000,
        rows: 4,
        seatsPerRow: 6,
      },
      {
        id: ids.showingMatrixBlue,
        film: ids.filmMatrix,
        hall: ids.hallBlue,
        startsAt: '2035-01-04T16:00:00.000Z',
        price: 12000,
        rows: 4,
        seatsPerRow: 6,
      },
      {
        id: ids.showingSpiritedRed,
        film: ids.filmSpiritedAway,
        hall: ids.hallRed,
        startsAt: '2035-01-05T20:00:00.000Z',
        price: 14000,
        rows: 5,
        seatsPerRow: 8,
      },
    ];

    for (const showing of showingSeeds) {
      await showings.updateOne(
        { _id: showing.id },
        {
          $setOnInsert: {
            _id: showing.id,
            film: showing.film,
            hall: showing.hall,
            startsAt: new Date(showing.startsAt),
            price: showing.price,
            seats: seats(showing.rows, showing.seatsPerRow),
            bookings: [],
          },
        },
        { upsert: true },
      );
    }

    const booking = {
      _id: ids.booking,
      seats: [{ row: 1, seat: 1 }],
      totalPrice: 12000,
      createdAt: new Date('2034-12-01T12:00:00.000Z'),
    } satisfies SeedBooking;

    await showings.updateOne(
      {
        _id: ids.showingMatrixRed,
        bookings: { $not: { $elemMatch: { _id: booking._id } } },
        seats: { $elemMatch: { row: 1, seat: 1, bookingId: null } },
      },
      {
        $push: { bookings: booking },
        $set: { 'seats.$[seat].bookingId': booking._id },
      },
      {
        arrayFilters: [
          { 'seat.row': 1, 'seat.seat': 1, 'seat.bookingId': null },
        ],
      },
    );

    console.log(
      'Mongo seed completed (idempotent; existing documents were preserved).',
    );
  } finally {
    await app.close();
  }
}

void seed().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
