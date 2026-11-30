#!/usr/bin/env node
'use strict';

/*
 * GoIT Cinema API homework 3 integration test.
 * Run after the API has been started, for example:
 *   BASE_URL=http://127.0.0.1:3107 node test/hw3-integration.js
 */

const assert = require('node:assert/strict');

const BASE_URL = (process.env.BASE_URL || 'http://127.0.0.1:3107').replace(/\/$/, '');
const TIMEOUT_MS = Number(process.env.TEST_TIMEOUT_MS || 30000);
const READY_TIMEOUT_MS = Number(process.env.READY_TIMEOUT_MS || 30000);
const suffix = `${Date.now()}-${process.pid}-${Math.random().toString(36).slice(2, 8)}`;
const state = { filmId: null, hallId: null, showingIds: [], bookingIds: [] };
const applicationErrors = [];

function fail(message, context) {
  const detail = context === undefined ? '' : `\n${JSON.stringify(context, null, 2)}`;
  throw new Error(`${message}${detail}`);
}

function idOf(value, label) {
  const candidate = value && (value.id ?? value._id ?? value.data?.id ?? value.data?._id);
  assert.ok(candidate, `${label}: response does not contain an id`);
  return String(candidate);
}

function assertNoPrivateIds(label, value) {
  const hasPrivateId = (current) => {
    if (Array.isArray(current)) return current.some(hasPrivateId);
    if (!current || typeof current !== 'object') return false;
    return Object.entries(current).some(([key, child]) => key === '_id' || hasPrivateId(child));
  };
  assert.equal(hasPrivateId(value), false, `${label}: output leaks _id`);
}

function listItems(value) {
  if (Array.isArray(value)) return value;
  return value?.items || value?.results || value?.data || [];
}

function datePart(iso) {
  return new Date(iso).toISOString().slice(0, 10);
}

async function request(method, path, body, expectedStatuses = [200, 201]) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      signal: controller.signal,
      headers: body === undefined
        ? { Accept: 'application/json' }
        : { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    fail(`${method} ${path} could not reach ${BASE_URL}: ${error.message}`);
  } finally {
    clearTimeout(timer);
  }

  const text = await response.text();
  let parsed = null;
  if (text) {
    try { parsed = JSON.parse(text); } catch { parsed = text; }
  }
  if (response.status >= 500) {
    const incident = { method, path, status: response.status, response: parsed };
    applicationErrors.push(incident);
    console.error(`APPLICATION ERROR: ${JSON.stringify(incident)}`);
  }
  if (!expectedStatuses.includes(response.status)) {
    fail(`${method} ${path} returned ${response.status}; expected ${expectedStatuses.join(' or ')}`, parsed);
  }
  return { status: response.status, body: parsed, headers: response.headers };
}

async function expectStatus(method, path, body, status) {
  return request(method, path, body, [status]);
}

async function waitForApplication() {
  const deadline = Date.now() + READY_TIMEOUT_MS;
  let last = 'no response';
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${BASE_URL}/films`, { headers: { Accept: 'application/json' } });
      if (response.status < 500) return;
      last = `HTTP ${response.status}`;
    } catch (error) {
      last = error.message;
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  fail(`Application did not become ready at ${BASE_URL} within ${READY_TIMEOUT_MS}ms (${last}).`);
}

async function main() {
  await waitForApplication();
  console.log(`Testing ${BASE_URL} (run suffix ${suffix})`);

  const filmResponse = await request('POST', '/films', {
    title: `HW3 integration film ${suffix}`,
    durationMinutes: 101,
    releaseYear: 2024,
  });
  const film = filmResponse.body;
  state.filmId = idOf(film, 'create film');
  assert.equal(film.title, `HW3 integration film ${suffix}`);
  assert.equal(film.durationMinutes, 101);
  assert.equal(film.releaseYear, 2024);
  assertNoPrivateIds('create film', film);

  await expectStatus('PATCH', `/films/${state.filmId}`, { title: null }, 400);
  await expectStatus('PATCH', `/films/${state.filmId}`, { durationMinutes: null }, 400);

  const hallName = `HW3 integration hall ${suffix}`;
  const hall = (await request('POST', '/halls', {
    name: hallName,
    rows: 3,
    seatsPerRow: 5,
  })).body;
  state.hallId = idOf(hall, 'create hall');
  assert.equal(hall.rows, 3);
  assert.equal(hall.seatsPerRow, 5);
  assertNoPrivateIds('create hall', hall);

  const detail = (await request('GET', `/halls/${state.hallId}`)).body;
  assertNoPrivateIds('hall detail', detail);
  assert.equal(detail.rows, 3, 'hall detail should report 3 rows');
  assert.equal(detail.seatsPerRow, 5, 'hall detail should report 5 seats per row');
  assert.ok(Array.isArray(detail.seats), 'hall detail should contain a seats array');
  assert.equal(detail.seats.length, 15, 'hall detail seats array should contain 15 seats');
  assert.deepEqual(detail.seats[0], { row: 1, seat: 1 });
  assert.deepEqual(detail.seats.at(-1), { row: 3, seat: 5 });
  await expectStatus('POST', '/halls', { name: hallName, rows: 3, seatsPerRow: 5 }, 409);

  const firstStartsAt = new Date(Date.now() + 7 * 86400000).toISOString();
  const secondStartsAt = new Date(Date.now() + 8 * 86400000).toISOString();
  const createShowing = async (startsAt) => (await request('POST', '/showings', {
    filmId: state.filmId,
    hallId: state.hallId,
    startsAt,
    price: 12500,
  })).body;
  const firstShowing = await createShowing(firstStartsAt);
  const secondShowing = await createShowing(secondStartsAt);
  state.showingIds.push(idOf(firstShowing, 'create first showing'), idOf(secondShowing, 'create second showing'));
  for (const showing of [firstShowing, secondShowing]) {
    assertNoPrivateIds('create showing', showing);
    assert.equal(showing.filmTitle, `HW3 integration film ${suffix}`);
    assert.equal(showing.hallName, hallName);
    assert.equal(showing.price, 12500);
  }

  // Missing referenced film/hall is a client error according to the API contract.
  await expectStatus('POST', '/showings', {
    filmId: '000000000000000000000000', hallId: state.hallId,
    startsAt: new Date(Date.now() + 9 * 86400000).toISOString(), price: 12500,
  }, 400);
  await expectStatus('POST', '/showings', {
    filmId: state.filmId, hallId: '000000000000000000000000',
    startsAt: new Date(Date.now() + 9 * 86400000).toISOString(), price: 12500,
  }, 400);
  await expectStatus('POST', '/showings', {
    filmId: 'not-an-object-id', hallId: state.hallId,
    startsAt: new Date(Date.now() + 9 * 86400000).toISOString(), price: 12500,
  }, 400);
  await expectStatus('GET', '/showings/not-an-object-id', undefined, 400);

  const allAsc = (await request('GET', '/showings?filmId=' + state.filmId + '&sort=asc&limit=100')).body;
  const ascItems = listItems(allAsc);
  assert.equal(ascItems.length, 2, 'film-filtered showing list should contain both created showings');
  assert.ok(ascItems.every((item) => item.filmTitle && item.hallName));
  assert.ok(new Date(ascItems[0].startsAt) <= new Date(ascItems[1].startsAt), 'asc sort must be chronological');

  const allDesc = (await request('GET', '/showings?filmId=' + state.filmId + '&sort=desc&limit=100')).body;
  const descItems = listItems(allDesc);
  assert.equal(descItems.length, 2);
  assert.ok(new Date(descItems[0].startsAt) >= new Date(descItems[1].startsAt), 'desc sort must be reverse chronological');
  assert.equal(descItems[0].id, ascItems[1].id);

  const filtered = (await request('GET', `/showings?date=${datePart(firstStartsAt)}&sort=asc`)).body;
  const filteredItems = listItems(filtered);
  assert.ok(filteredItems.some((item) => item.id === state.showingIds[0]), 'date filter must use YYYY-MM-DD and include first showing');
  assert.ok(filteredItems.every((item) => datePart(item.startsAt) === datePart(firstStartsAt)));

  const seatMap = (await request('GET', `/showings/${state.showingIds[0]}/seats`)).body;
  assertNoPrivateIds('seat map', seatMap);
  assert.ok(Array.isArray(seatMap), 'seat map should be an array');
  assert.equal(seatMap.length, 15);
  assert.ok(seatMap.every((seat) => seat.isBooked === false));

  const showingPath = `/showings/${state.showingIds[0]}/bookings`;
  await expectStatus('POST', showingPath, { seats: [] }, 400);
  await expectStatus('POST', showingPath, { seats: ['bad-seat'] }, 400);
  await expectStatus('POST', showingPath, { seats: [{ row: 1, seat: 1 }, { row: 1, seat: 1 }] }, 400);
  await expectStatus('POST', showingPath, { seats: [{ row: 0, seat: 1 }] }, 400);
  await expectStatus('POST', showingPath, { seats: [{ row: 1, seat: 6 }] }, 400);
  await expectStatus('POST', '/showings/not-an-object-id/bookings', { seats: [{ row: 1, seat: 1 }] }, 400);

  const firstBooking = (await request('POST', showingPath, {
    seats: [{ row: 1, seat: 1 }, { row: 1, seat: 2 }],
  })).body;
  state.bookingIds.push(idOf(firstBooking, 'first booking'));
  assertNoPrivateIds('create booking', firstBooking);
  assert.deepEqual(firstBooking.seats, [{ row: 1, seat: 1 }, { row: 1, seat: 2 }]);
  assert.equal(firstBooking.totalPrice, 25000);
  assert.equal(firstBooking.showingId, state.showingIds[0]);

  const conflict = await expectStatus('POST', showingPath, {
    seats: [{ row: 1, seat: 2 }, { row: 1, seat: 3 }],
  }, 409);
  assertNoPrivateIds('conflicting booking response', conflict.body);
  const afterConflict = (await request('GET', showingPath)).body;
  assert.equal(afterConflict.length, 1, 'mixed-seat conflict must not partially create a booking');
  assert.deepEqual(afterConflict[0].seats, [{ row: 1, seat: 1 }, { row: 1, seat: 2 }]);

  const independent = (await request('POST', showingPath, {
    seats: [{ row: 1, seat: 3 }],
  })).body;
  state.bookingIds.push(idOf(independent, 'independent booking'));
  assert.equal(independent.totalPrice, 12500);

  const bookings = (await request('GET', '/bookings')).body;
  assertNoPrivateIds('all bookings list', bookings);
  assert.ok(Array.isArray(bookings), 'GET /bookings should return an array without a filter');
  const listedBookingIds = new Set(bookings.map((booking) => String(booking.id)));
  assert.ok(listedBookingIds.has(state.bookingIds[0]), 'GET /bookings should include the first booking');
  assert.ok(listedBookingIds.has(state.bookingIds[1]), 'GET /bookings should include the independent booking');

  const race = await Promise.allSettled([
    request('POST', showingPath, { seats: [{ row: 1, seat: 4 }] }, [201, 409]),
    request('POST', showingPath, { seats: [{ row: 1, seat: 4 }] }, [201, 409]),
  ]);
  const raceStatuses = race.map((result) => result.status === 'fulfilled' ? result.value.status : null).sort();
  assert.deepEqual(raceStatuses, [201, 409], 'simultaneous same-seat bookings must produce exactly one 201 and one 409');
  const raceWinner = race.find((result) => result.status === 'fulfilled' && result.value.status === 201);
  assert.ok(raceWinner, 'one concurrent booking must win');
  state.bookingIds.push(idOf(raceWinner.value.body, 'race booking'));

  await request('DELETE', `/bookings/${state.bookingIds[0]}`, undefined, [204]);
  const freed = (await request('POST', showingPath, { seats: [{ row: 1, seat: 1 }] })).body;
  state.bookingIds.push(idOf(freed, 'rebook freed seat'));
  await expectStatus('DELETE', '/bookings/000000000000000000000000', undefined, 404);

  // Referenced resources cannot be deleted while showings/bookings still use them.
  await expectStatus('DELETE', `/films/${state.filmId}`, undefined, 409);
  await expectStatus('DELETE', `/halls/${state.hallId}`, undefined, 409);

  if (applicationErrors.length) {
    fail('API returned one or more 5xx responses; application bugs were captured above.', applicationErrors);
  }
  console.log('PASS: HW3 integration requirements verified end-to-end.');
}

main().catch((error) => {
  console.error(`FAIL: ${error.message}`);
  if (applicationErrors.length) console.error(`5xx report: ${JSON.stringify(applicationErrors, null, 2)}`);
  process.exitCode = 1;
});
