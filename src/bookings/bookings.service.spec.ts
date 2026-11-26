import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';

jest.mock('@nestjs/mongoose', () => ({
  InjectModel: () => () => undefined,
  Prop: () => () => undefined,
  Schema: () => () => undefined,
  SchemaFactory: { createForClass: () => ({}) },
}));

import { BookingsService } from './bookings.service';

type SeatCondition = {
  seats: { $elemMatch: { row: number; seat: number; bookingId: null } };
};
type UpdateFilter = {
  _id?: Types.ObjectId;
  $and?: SeatCondition[];
  'bookings._id'?: Types.ObjectId;
};
type UpdateDocument = {
  $push?: { bookings: Record<string, unknown> };
  $set?: Record<string, unknown>;
  $pull?: { bookings: { _id: Types.ObjectId } };
};
type UpdateOptions = { arrayFilters: Array<Record<string, unknown>> };
type UpdateResult = { matchedCount: number };
type QueryMock = {
  populate: jest.MockedFunction<(path: string, select: string) => QueryMock>;
  lean: jest.MockedFunction<() => Promise<unknown>>;
};

type ShowingsMock = {
  findById: jest.MockedFunction<
    (id: string, projection?: Record<string, number>) => QueryMock
  >;
  find: jest.Mock;
  updateOne: jest.Mock<
    Promise<UpdateResult>,
    [UpdateFilter, UpdateDocument, UpdateOptions]
  >;
};

const showingId = new Types.ObjectId().toHexString();
const bookingId = new Types.ObjectId();

describe('BookingsService', () => {
  let service: BookingsService;
  let showings: ShowingsMock;
  let currentQuery: QueryMock;

  beforeEach(() => {
    currentQuery = {
      populate: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue({
        _id: new Types.ObjectId(showingId),
        hall: { rows: 3, seatsPerRow: 5 },
        price: 125,
      }),
    };
    showings = {
      findById: jest.fn((id: string) =>
        id === showingId
          ? currentQuery
          : {
              populate: jest.fn().mockReturnThis(),
              lean: jest.fn().mockResolvedValue(null),
            },
      ),
      find: jest.fn(),
      updateOne: jest
        .fn<
          Promise<UpdateResult>,
          [UpdateFilter, UpdateDocument, UpdateOptions]
        >()
        .mockResolvedValue({ matchedCount: 1 }),
    };
    service = new BookingsService(showings as never);
  });

  it('creates a booking with the calculated total and one atomic seat update', async () => {
    const booking = await service.create(showingId, {
      seats: [
        { row: 1, seat: 1 },
        { row: 1, seat: 2 },
      ],
    });

    expect(currentQuery.populate).toHaveBeenCalledWith(
      'hall',
      'rows seatsPerRow',
    );
    expect(showings.updateOne).toHaveBeenCalledTimes(1);
    const [filter, update, options] = showings.updateOne.mock.calls[0];
    expect(filter._id).toEqual(new Types.ObjectId(showingId));
    expect(filter.$and).toEqual([
      { seats: { $elemMatch: { row: 1, seat: 1, bookingId: null } } },
      { seats: { $elemMatch: { row: 1, seat: 2, bookingId: null } } },
    ]);
    expect(update.$push?.bookings).toMatchObject({
      seats: [
        { row: 1, seat: 1 },
        { row: 1, seat: 2 },
      ],
      totalPrice: 250,
    });
    expect(update.$set?.['seats.$[target].bookingId']).toBeInstanceOf(
      Types.ObjectId,
    );
    expect(options.arrayFilters).toEqual([
      {
        $or: [
          { 'target.row': 1, 'target.seat': 1, 'target.bookingId': null },
          { 'target.row': 1, 'target.seat': 2, 'target.bookingId': null },
        ],
      },
    ]);
    expect(booking).toMatchObject({
      showingId,
      totalPrice: 250,
      seats: [
        { row: 1, seat: 1 },
        { row: 1, seat: 2 },
      ],
    });
    expect(Types.ObjectId.isValid(booking.id)).toBe(true);
  });

  it('rejects duplicate seats before reading or writing MongoDB', async () => {
    await expect(
      service.create(showingId, {
        seats: [
          { row: 1, seat: 1 },
          { row: 1, seat: 1 },
        ],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(showings.findById).not.toHaveBeenCalled();
    expect(showings.updateOne).not.toHaveBeenCalled();
  });

  it('rejects seats outside the hall before the atomic update', async () => {
    await expect(
      service.create(showingId, { seats: [{ row: 4, seat: 1 }] }),
    ).rejects.toEqual(new BadRequestException('Місце відсутнє в залі'));
    expect(showings.updateOne).not.toHaveBeenCalled();
  });

  it('rejects a missing showing before any write', async () => {
    await expect(
      service.create(new Types.ObjectId().toHexString(), {
        seats: [{ row: 1, seat: 1 }],
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(showings.updateOne).not.toHaveBeenCalled();
  });

  it('maps a failed atomic match to a seat conflict without creating a booking', async () => {
    showings.updateOne.mockResolvedValueOnce({ matchedCount: 0 });
    await expect(
      service.create(showingId, { seats: [{ row: 1, seat: 1 }] }),
    ).rejects.toEqual(
      new ConflictException('Одне або кілька місць уже заброньовані'),
    );
  });

  it('clears the booked seat and pulls the embedded booking atomically', async () => {
    await service.remove(bookingId.toHexString());
    const [filter, update, options] = showings.updateOne.mock.calls[0];
    expect(filter).toEqual({ 'bookings._id': bookingId });
    expect(update).toEqual({
      $set: { 'seats.$[seat].bookingId': null },
      $pull: { bookings: { _id: bookingId } },
    });
    expect(options).toEqual({
      arrayFilters: [{ 'seat.bookingId': bookingId }],
    });
  });

  it('returns 404 when removing an unknown booking', async () => {
    showings.updateOne.mockResolvedValueOnce({ matchedCount: 0 });
    await expect(
      service.remove(bookingId.toHexString()),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
