import { useNavigate } from 'react-router';

import { Menu, type MenuItem } from '@/components/ui/Menu';
import type { TripDetailView } from '@/lib/api/types';
import { downloadFile, tripToIcs } from '@/lib/ics';

import { useToggleMute } from '../api';

type Props = { trip: TripDetailView };

/** Three-dot menu on Trip details for the host and travellers (spec 7.10). */
export function TripMenu({ trip }: Props) {
  const navigate = useNavigate();
  const { mutate: setMuted } = useToggleMute(trip.id);
  const items: MenuItem[] = [
    {
      label: 'Add to Calendar',
      onSelect: () => downloadFile('yalla-trip.ics', 'text/calendar', tripToIcs(trip)),
    },
    {
      label: trip.muted ? 'Unmute Notifications' : 'Mute Notifications',
      onSelect: () => setMuted(!trip.muted),
    },
  ];
  if (trip.is_host && trip.status !== 'completed') {
    items.push({
      label: 'Edit Trip Details',
      onSelect: () => void navigate(`/trips/${trip.id}/edit`),
    });
  }
  return <Menu label="Trip actions" items={items} />;
}
