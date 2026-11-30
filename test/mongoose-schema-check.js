'use strict';

const assert = require('node:assert/strict');
const { HallSchema } = require('../dist/schemas/hall.schema');
const {
  ShowingBookingSchema,
  ShowingBookingSeatSchema,
  ShowingSeatSchema,
} = require('../dist/schemas/showing.schema');

const nameIndex = HallSchema.indexes().find(
  ([keys, options]) => keys.name === 1 && options.unique === true,
);
assert.ok(nameIndex, 'Hall.name must have a unique index');
assert.equal(HallSchema.path('nameNormalized'), undefined);

const bookingSeatsPath = ShowingBookingSchema.path('seats');
assert.equal(
  bookingSeatsPath.schema,
  ShowingBookingSeatSchema,
  'ShowingBooking.seats must use the dedicated booking-seat schema',
);
assert.ok(bookingSeatsPath.schema.path('row'));
assert.ok(bookingSeatsPath.schema.path('seat'));
assert.equal(
  ShowingSeatSchema.path('bookingId').options.ref,
  undefined,
  'bookingId must not reference a nonexistent Booking model',
);

console.log('PASS: Hall and Showing Mongoose schema requirements verified.');
