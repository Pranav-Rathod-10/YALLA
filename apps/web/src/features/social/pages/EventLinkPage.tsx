import { Navigate, useParams } from 'react-router';

/** Shared event links (`/e/{id}`) when the API is not serving its public page for them. */
export function EventLinkPage() {
  const { eventId = '' } = useParams();
  return <Navigate to={`/social?event=${encodeURIComponent(eventId)}`} replace />;
}
