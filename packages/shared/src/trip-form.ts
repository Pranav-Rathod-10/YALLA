import type { Place, Schemas } from '@yalla/api-client';

import { localParts, toHhMmSs } from './departure';

type TripPatch = Schemas['TripUpdate'];

/** Match the API's `cab_max_seats` and `own_car_max_seats`. */
export const MAX_SEATS = { cab: 3, own_car: 6 } as const;
export const MIN_SEATS = 1;
/** Matches the API's `max_checkpoints`. */
export const MAX_CHECKPOINTS = 5;

/** What the Post a Trip screen holds while the user fills it in (spec 7.5). */
export type PostTripForm = {
  rideType: Schemas['RideType'];
  to: Place | null;
  from: Place | null;
  /** Places to drive through, in order. */
  checkpoints: Place[];
  /** Local date at the pickup, `YYYY-MM-DD`. */
  date: string | null;
  departure: { startMin: number; windowMin: 15 | 30 } | null;
  seats: number;
  joining: Schemas['Joining'];
  femalesOnly: boolean;
  shareCost: boolean;
  /** Own car: rupees per seat, chosen by the host. */
  price: number | null;
  /** Own car: what riders should look for. */
  car: string;
  /** Own car: licence, private car and insurance confirmed on this form. */
  carConfirmed: boolean;
};

export const initialForm = (): PostTripForm => ({
  rideType: 'cab',
  to: null,
  from: null,
  checkpoints: [],
  date: null,
  departure: null,
  seats: 2,
  joining: 'approval',
  femalesOnly: false,
  shareCost: true,
  price: null,
  car: '',
  carConfirmed: false,
});

/** Destination, starting point, date and departure time are required, and a price for own cars. */
export const isComplete = (form: PostTripForm): boolean =>
  form.to !== null &&
  form.from !== null &&
  form.departure !== null &&
  /^\d{4}-\d{2}-\d{2}$/.test(form.date ?? '') &&
  form.seats >= MIN_SEATS &&
  form.seats <= MAX_SEATS[form.rideType] &&
  (form.rideType === 'cab' || (form.price !== null && form.price >= 0));

/**
 * Body for `POST /v1/trips`. Returns null until the form is complete.
 * The title is left for the server to default (the prototype uses `Trip to {destination}`).
 */
export function toTripCreate(form: PostTripForm): Schemas['TripCreate'] | null {
  if (!isComplete(form)) return null;
  const f = form as Required<PostTripForm> & { to: Place; from: Place };
  const own = f.rideType === 'own_car';
  return {
    ride_type: f.rideType,
    from_place_id: f.from.id,
    to_place_id: f.to.id,
    checkpoint_ids: f.checkpoints.map((c) => c.id),
    depart_date: f.date!,
    window_start: toHhMmSs(f.departure!.startMin),
    window_minutes: f.departure!.windowMin,
    passenger_seats: f.seats,
    joining: f.joining,
    females_only: f.femalesOnly,
    cost_shared: own || f.shareCost,
    ...(own ? { cost_per_person: f.price } : {}),
    title: `Trip to ${f.to.name}`,
    vehicle: own ? f.car.trim() || null : 'Cab',
    car_confirmed: own && f.carConfirmed,
  };
}

/** The form prefilled from an existing trip, for Edit Trip (spec 7.13). */
export function formFromTrip(trip: Schemas['TripDetail']): PostTripForm {
  const { date, startMin } = localParts(trip.departs_at, trip.timezone);
  return {
    rideType: trip.ride_type,
    to: trip.to_place,
    from: trip.from_place,
    checkpoints: trip.checkpoints,
    date,
    departure: { startMin, windowMin: trip.window_minutes as 15 | 30 },
    seats: trip.passenger_seats,
    joining: trip.joining,
    femalesOnly: trip.females_only,
    shareCost: trip.cost_shared,
    price: trip.cost_per_person,
    car: trip.vehicle,
    carConfirmed: false,
  };
}

/** Body for `PATCH /v1/trips/{id}` (GAP-05). Null until the form is complete. */
export function toTripPatch(form: PostTripForm): TripPatch | null {
  const body = toTripCreate(form);
  if (!body) return null;
  // The title and ride type stay as they are, and so does the vehicle of a cab.
  const fields: Partial<typeof body> = { ...body };
  delete fields.title;
  delete fields.ride_type;
  delete fields.car_confirmed;
  if (form.rideType === 'cab') delete fields.vehicle;
  return fields;
}
