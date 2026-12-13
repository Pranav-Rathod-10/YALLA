import { Navigate, useParams } from 'react-router';

/** Shared invite links (`/t/{id}`) open trip details; sign-in happens first via RequireAuth. */
export function TripLinkPage() {
  const { tripId = '' } = useParams();
  return <Navigate to={`/trips/${tripId}`} replace />;
}
