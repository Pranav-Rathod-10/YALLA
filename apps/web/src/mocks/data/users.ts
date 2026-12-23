import type { Schemas } from '@yalla/api-client';

import type { MeProfile } from '@/lib/api/types';

import { placeByName } from './places';

type UserSummary = Schemas['UserSummary'];

const u = (id: string, name: string): UserSummary => ({ id: `user-${id}`, name });

export const users = {
  me: u('me', 'Pranav Rathod'),
  rohan: u('rohan', 'Rohan S'),
  aditi: u('aditi', 'Aditi M'),
  meera: u('meera', 'Meera N'),
  vikram: u('vikram', 'Vikram P'),
  kabir: u('kabir', 'Kabir J'),
  sana: u('sana', 'Sana K'),
  dev: u('dev', 'Dev R'),
} as const;

export const byName = (name: string): UserSummary => {
  const found = Object.values(users).find((x) => x.name === name);
  if (!found) throw new Error(`Unknown mock user: ${name}`);
  return found;
};

// Spec section 11 `me`. Age, trips, buddies and rating are not in the API yet (GAP-10).
export const me: MeProfile = {
  id: users.me.id,
  name: users.me.name,
  phone: '+919800000000',
  email: null,
  avatar_url: null,
  onboarded: true,
  gender: 'male',
  gender_verified: false,
  home_place_id: placeByName('Panjim').id,
  car_confirmed_at: null,
  home_place: placeByName('Panjim'),
  created_at: '2025-03-01T00:00:00Z',
  trips_count: 12,
  buddies_count: 78,
  rating: 4.8,
  last_trip_at: '2026-11-14T10:00:00Z',
  age: 28,
};
