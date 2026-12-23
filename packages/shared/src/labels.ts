import type { Schemas } from '@yalla/api-client';

export const requestStatusLabel: Record<Schemas['RequestStatus'], string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  declined: 'Declined',
  cancelled: 'Cancelled',
};

/** Home screen cards, in order. */
export const homeCards = [
  { art: 'trips', to: '/trips', title: 'Trips', line: 'Find trips. Join the ride' },
  { art: 'requests', to: '/requests', title: 'Requests', line: 'Track your requests' },
  { art: 'post', to: '/post-trip', title: 'Post a trip', line: 'Plan it. Post it.' },
  { art: 'social', to: '/social', title: 'Social', line: 'Rides to big concerts.' },
] as const;

export const yallaPicks = [
  { title: 'Beach hopping', line: 'Sun, sand and shacks' },
  { title: 'Falls and treks', line: 'Monsoon and beyond' },
  { title: 'Heritage drives', line: 'Old Goa to Fontainhas' },
] as const;

/** What each permission lets an AI assistant do. */
export const assistantMay: Record<string, string> = {
  'yalla:read': 'find rides',
  'yalla:book': 'book and cancel',
  'yalla:chat': 'read and send messages',
  'yalla:host': 'post and manage your trips',
  'yalla:profile': 'see and change your profile',
};

/** What an AI assistant did, per tool. */
export const assistantDid: Record<string, string> = {
  book_ride: 'Booked or asked for a ride',
  cancel_booking: 'Cancelled a booking',
  ask_host: 'Asked a host a question',
  reply_to_question: 'Answered a question',
  send_message: 'Sent a chat message',
  post_trip: 'Posted a trip',
  edit_trip: 'Changed a trip',
  delete_trip: 'Deleted a trip',
  start_ride: 'Started a ride',
  decide_request: 'Answered a join request',
  update_profile: 'Changed your profile',
  save_place: 'Saved a place',
};
