import { initialForm, toTripCreate, type PostTripForm } from '@yalla/shared';
import { router } from 'expo-router';

import { TripForm } from '../components/TripForm';
import { api, unwrap } from '../lib/api';
import { useTripAction } from '../lib/queries';

/** Post a trip: share a cab, or seats in your own car (spec 7.5). */
export default function PostTrip() {
  const post = useTripAction(
    async (form: PostTripForm) =>
      unwrap(await api.POST('/v1/trips', { body: toTripCreate(form)! })),
    (trip) => router.replace(`/trip/${trip.id}`),
  );
  return (
    <TripForm
      title="Post a trip"
      initial={initialForm()}
      submitLabel={post.isPending ? 'Posting…' : 'Post Trip'}
      busy={post.isPending}
      onSubmit={(form) => post.mutate(form)}
    />
  );
}
