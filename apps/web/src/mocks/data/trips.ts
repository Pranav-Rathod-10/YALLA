import type { Trip } from '@yalla/api-client';

import { placeByName } from './places';
import { addMinutes, istInstant } from './time';
import { byName } from './users';

export type Seed = {
  day: number; // days from today
  startMin: number; // minutes since midnight
  title: string;
  tag: string;
  from: string;
  to: string;
  ride: string;
  cost: number;
  going: number; // includes the host
  pickup: string;
  people: string[]; // first person is the host
  femalesOnly?: boolean;
};

// Spec section 11 trips. Dates are relative to today so they never go stale.
const seeds: Seed[] = [
  {
    day: 1,
    startMin: 360,
    title: 'Dudhsagar Falls Day Trip',
    tag: 'Day trip',
    from: 'Panjim',
    to: 'Dudhsagar Falls',
    ride: 'Cab (SUV)',
    cost: 900,
    going: 2,
    pickup: 'Panjim bus stand',
    people: ['Rohan S', 'Aditi M'],
  },
  {
    day: 1,
    startMin: 420,
    title: 'Gokarna Weekend Road Trip',
    tag: 'Road trip',
    from: 'Margao',
    to: 'Gokarna',
    ride: 'Cab (Sedan)',
    cost: 1800,
    going: 3,
    pickup: 'Margao railway station',
    people: ['Meera N', 'Vikram P', 'Kabir J'],
  },
  {
    day: 2,
    startMin: 960,
    title: 'North Goa Beach Hopping',
    tag: 'Beach',
    from: 'Calangute',
    to: 'Vagator',
    ride: 'Cab (Hatchback)',
    cost: 500,
    going: 2,
    pickup: 'Calangute circle',
    people: ['Sana K', 'Dev R'],
    femalesOnly: true,
  },
  {
    day: 6,
    startMin: 1260,
    title: 'Hampi 3-Day Trip',
    tag: 'Long trip',
    from: 'Vasco da Gama',
    to: 'Hampi',
    ride: 'Cab (SUV)',
    cost: 4200,
    going: 3,
    pickup: 'Vasco da Gama station',
    people: ['Vikram P', 'Meera N', 'Sana K'],
  },
  {
    day: 1,
    startMin: 960,
    title: 'Sunset Beats: ride there',
    tag: 'Concert',
    from: 'Panjim',
    to: 'Vagator',
    ride: 'Cab (Sedan)',
    cost: 350,
    going: 2,
    pickup: 'Panjim bus stand',
    people: ['Aditi M', 'Rohan S'],
  },
  {
    day: 2,
    startMin: 0,
    title: 'Sunset Beats: ride back',
    tag: 'Concert',
    from: 'Vagator',
    to: 'Panjim',
    ride: 'Cab (Sedan)',
    cost: 350,
    going: 3,
    pickup: 'Vagator main gate',
    people: ['Kabir J', 'Sana K', 'Dev R'],
  },
  {
    day: 7,
    startMin: 1140,
    title: 'Electro Dunes: ride there',
    tag: 'Concert',
    from: 'Panjim',
    to: 'Anjuna',
    ride: 'Cab (SUV)',
    cost: 300,
    going: 1,
    pickup: 'Panjim bus stand',
    people: ['Meera N'],
  },
  {
    day: 8,
    startMin: 60,
    title: 'Electro Dunes: ride back',
    tag: 'Concert',
    from: 'Anjuna',
    to: 'Panjim',
    ride: 'Cab (SUV)',
    cost: 300,
    going: 2,
    pickup: 'Anjuna flea market gate',
    people: ['Vikram P', 'Aditi M'],
  },
];

const WINDOW_MINUTES = 30;
const SEATS = 3; // passenger seats; the cab holds the host plus up to 3

export type MockTrip = Trip & { traveller_ids: string[] };

export function buildTrip(seed: Seed, index: number): MockTrip {
  const departs = istInstant(seed.day, seed.startMin);
  const taken = seed.going - 1;
  const host = byName(seed.people[0]!);
  return {
    id: `trip-${index}`,
    ride_type: 'cab',
    title: seed.title,
    tag: seed.tag,
    host,
    from_place: placeByName(seed.from),
    to_place: placeByName(seed.to),
    pickup: seed.pickup,
    checkpoints: [],
    drive_minutes: 45,
    ride_minutes: 60,
    distance_km: 32.4,
    route_polyline: null,
    started_at: null,
    arrives_at: addMinutes(departs, 60),
    departs_at: departs,
    window_minutes: WINDOW_MINUTES,
    window_ends_at: addMinutes(departs, WINDOW_MINUTES),
    timezone: 'Asia/Kolkata',
    passenger_seats: SEATS,
    seats_taken: taken,
    seats_left: SEATS - taken,
    vehicle: seed.ride,
    cost_per_person: seed.cost,
    cost_shared: true,
    joining: 'approval',
    females_only: seed.femalesOnly ?? false,
    status: taken >= SEATS ? 'full' : 'open',
    full: false,
    board_open: true,
    cohost_id: null,
    muted: false,
    can_request: true,
    travellers: seed.people.slice(0, 4).map((n) => byName(n)),
    saved: false,
    is_host: false,
    is_traveller: false,
    my_request: null,
    traveller_ids: seed.people.map((n) => byName(n).id),
  };
}

export const tripSeeds = seeds;
export const initialTrips = (): MockTrip[] => seeds.map(buildTrip);
