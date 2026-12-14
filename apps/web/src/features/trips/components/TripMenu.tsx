import { useState } from 'react';
import { useNavigate } from 'react-router';

import { Menu, type MenuItem } from '@/components/ui/Menu';
import { toast } from '@/components/ui/Toaster';

type Props = { tripId: string; isHost: boolean; completed: boolean };

/**
 * Three-dot menu on Trip details (spec 7.10). Each action only shows a toast for now:
 * calendar and mute (GAP-09) have no behaviour behind them yet.
 */
export function TripMenu({ tripId, isHost, completed }: Props) {
  const navigate = useNavigate();
  const [muted, setMuted] = useState(false);
  const items: MenuItem[] = [
    { label: 'Add to Calendar', onSelect: () => toast('Added to your calendar') },
    {
      label: muted ? 'Unmute Notifications' : 'Mute Notifications',
      onSelect: () => {
        setMuted(!muted);
        toast(muted ? 'Notifications unmuted' : 'Notifications muted');
      },
    },
  ];
  if (isHost && !completed) {
    items.push({
      label: 'Edit Trip Details',
      onSelect: () => void navigate(`/trips/${tripId}/edit`),
    });
  }
  return <Menu label="Trip actions" items={items} />;
}
