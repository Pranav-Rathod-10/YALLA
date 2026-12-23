import { expect, it } from 'vitest';

import { placeByName } from '@/mocks/data/places';

import { initialForm, isComplete, toTripCreate, type PostTripForm } from '@yalla/shared';

const filled = (patch: Partial<PostTripForm> = {}): PostTripForm => ({
  ...initialForm(),
  to: placeByName('Gokarna'),
  from: placeByName('Panjim'),
  date: '2026-12-24',
  departure: { startMin: 1080, windowMin: 30 },
  ...patch,
});

it('starts with the spec defaults', () => {
  expect(initialForm()).toMatchObject({
    seats: 2,
    joining: 'approval',
    femalesOnly: false,
    shareCost: true,
    to: null,
    from: null,
    date: null,
    departure: null,
  });
});

it('is incomplete until all four required fields are set', () => {
  expect(isComplete(initialForm())).toBe(false);
  expect(isComplete(filled({ to: null }))).toBe(false);
  expect(isComplete(filled({ from: null }))).toBe(false);
  expect(isComplete(filled({ date: null }))).toBe(false);
  expect(isComplete(filled({ departure: null }))).toBe(false);
  expect(isComplete(filled())).toBe(true);
});

it('rejects seats outside 1 to 3', () => {
  expect(isComplete(filled({ seats: 0 }))).toBe(false);
  expect(isComplete(filled({ seats: 4 }))).toBe(false);
  expect(isComplete(filled({ seats: 3 }))).toBe(true);
});

it('maps a complete form to the API body', () => {
  const body = toTripCreate(filled({ joining: 'instant', femalesOnly: true, shareCost: false }));
  expect(body).toEqual({
    ride_type: 'cab',
    car_confirmed: false,
    from_place_id: placeByName('Panjim').id,
    to_place_id: placeByName('Gokarna').id,
    checkpoint_ids: [],
    depart_date: '2026-12-24',
    window_start: '18:00:00',
    window_minutes: 30,
    passenger_seats: 2,
    joining: 'instant',
    females_only: true,
    cost_shared: false,
    title: 'Trip to Gokarna',
    vehicle: 'Cab',
  });
});

it('returns null for an incomplete form', () => {
  expect(toTripCreate(initialForm())).toBeNull();
});

it('turns a trip back into form values and a patch body', async () => {
  const { formFromTrip, toTripPatch } = await import('@yalla/shared');
  const { mockTrips } = await import('@/mocks/handlers/trips');
  const trip = {
    ...mockTrips().find((t) => t.id === 'trip-9')!,
    my_request: null,
    is_traveller: false,
  };
  const form = formFromTrip(trip);
  expect(form.to?.name).toBe('Margao');
  expect(form.departure).toEqual({ startMin: 600, windowMin: 30 });
  const patch = toTripPatch(form)!;
  expect(patch).toMatchObject({ window_start: '10:00:00', window_minutes: 30 });
  expect(patch).not.toHaveProperty('title');
  expect(patch).not.toHaveProperty('vehicle');
});

it('needs a price for your own car, and allows more seats', () => {
  const car = (patch: Partial<PostTripForm> = {}) =>
    filled({ rideType: 'own_car', price: 300, ...patch });
  expect(isComplete(car())).toBe(true);
  expect(isComplete(car({ price: 0 }))).toBe(true); // a free ride
  expect(isComplete(car({ price: null }))).toBe(false);
  expect(isComplete(car({ seats: 6 }))).toBe(true);
  expect(isComplete(car({ seats: 7 }))).toBe(false);
  expect(toTripCreate(car({ car: '  White Swift ', carConfirmed: true }))).toMatchObject({
    ride_type: 'own_car',
    cost_per_person: 300,
    cost_shared: true,
    vehicle: 'White Swift',
    car_confirmed: true,
  });
  // Something typed before switching back to a cab is not sent.
  expect(toTripCreate(filled({ price: 300 }))).not.toHaveProperty('cost_per_person');
});

it('sends the price and car when editing an own car ride, not its type', async () => {
  const { toTripPatch } = await import('@yalla/shared');
  const patch = toTripPatch(filled({ rideType: 'own_car', price: 250, car: 'Red Nexon' }))!;
  expect(patch).toMatchObject({ cost_per_person: 250, vehicle: 'Red Nexon' });
  expect(patch).not.toHaveProperty('ride_type');
  expect(patch).not.toHaveProperty('car_confirmed');
});
