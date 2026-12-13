import type { Seed } from './trips';

/**
 * Trips hosted by the signed-in mock user, beyond the spec section 11 sample.
 * - `trip-8` is full, so the "You are hosting" label and TRIP FULL stamp have something to show.
 * - `trip-9` has requests to manage and one traveller who dropped out.
 */
export const fullOwnTripSeed: Seed = {
  day: 3,
  startMin: 1020,
  title: 'Old Goa Heritage Drive',
  tag: 'Day trip',
  from: 'Panjim',
  to: 'Old Goa',
  ride: 'Cab (SUV)',
  cost: 250,
  going: 4,
  pickup: 'Panjim market',
  people: ['Pranav Rathod', 'Rohan S', 'Meera N', 'Kabir J'],
};

export const managedTripSeed: Seed = {
  day: 4,
  startMin: 600,
  title: 'Margao Food Trail',
  tag: 'Day trip',
  from: 'Panjim',
  to: 'Margao',
  ride: 'Cab (Sedan)',
  cost: 400,
  going: 2,
  pickup: 'Panjim bus stand',
  people: ['Pranav Rathod', 'Dev R'],
};

/** A finished trip the signed-in user travelled on, so its Trip Board is frozen. */
export const completedTripSeed: Seed = {
  day: -3,
  startMin: 1080,
  title: 'Anjuna Sunset Ride',
  tag: 'Day trip',
  from: 'Panjim',
  to: 'Anjuna',
  ride: 'Cab (Sedan)',
  cost: 300,
  going: 3,
  pickup: 'Panjim market',
  people: ['Aditi M', 'Pranav Rathod', 'Rohan S'],
};

export const FULL_OWN_TRIP_ID = 'trip-8';
export const MANAGED_TRIP_ID = 'trip-9';
export const COMPLETED_TRIP_ID = 'trip-10';
