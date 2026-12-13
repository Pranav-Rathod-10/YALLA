import { useState } from 'react';

import { Menu, type MenuItem } from '@/components/ui/Menu';
import { toast } from '@/components/ui/Toaster';

type Props = { isHost: boolean; completed: boolean };

/**
 * Three-dot menu on Trip details (spec 7.10). Each action only shows a toast for now:
 * calendar, mute (GAP-09) and edit (GAP-05) have no behaviour behind them yet.
 */
export function TripMenu({ isHost, completed }: Props) {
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
      onSelect: () => toast('Editing trips is not available yet'),
    });
  }
  return <Menu label="Trip actions" items={items} />;
}
