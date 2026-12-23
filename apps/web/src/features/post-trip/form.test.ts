import { expect, it } from 'vitest';

import { placeByName } from '@/mocks/data/places';

import { initialForm, isComplete, toTripCreate, type PostTripForm } from './form';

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
  const { formFromTrip, toTripPatch } = await import('./form');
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
