import { useState } from 'react';

import { Avatar } from '@/components/ui/Avatar';
import { AvatarStack } from '@/components/ui/AvatarStack';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { Menu } from '@/components/ui/Menu';
import { Pill } from '@/components/ui/Pill';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Sheet } from '@/components/ui/Sheet';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusPill } from '@/components/ui/StatusPill';
import { Stepper } from '@/components/ui/Stepper';
import { Switch } from '@/components/ui/Switch';
import { toast } from '@/components/ui/Toaster';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-subtle text-xs font-semibold tracking-wide uppercase">{title}</h2>
      {children}
    </section>
  );
}

/** Development-only gallery of the UI kit. Not shipped in production builds. */
export function KitPage() {
  const [seats, setSeats] = useState(2);
  const [on, setOn] = useState(true);
  const [seg, setSeg] = useState<'sent' | 'received'>('sent');
  const [dest, setDest] = useState<string | undefined>('Vagator');
  const [sheet, setSheet] = useState(false);

  return (
    <div className="flex flex-col gap-8 px-[18px] py-6">
      <h1 className="font-display text-[26px] font-bold">UI kit</h1>

      <Section title="Buttons">
        <Button block>Post Trip</Button>
        <Button block variant="secondary">
          Send Query
        </Button>
        <Button block variant="danger">
          Log out
        </Button>
        <Button block disabled>
          Disabled
        </Button>
      </Section>

      <Section title="Chips">
        <div className="flex gap-2 overflow-x-auto">
          <Chip
            label="Destination"
            value={dest}
            onClick={() => setDest('Vagator')}
            onClear={() => setDest(undefined)}
          />
          <Chip label="Start point" />
          <Chip label="Departure time" />
        </div>
      </Section>

      <Section title="Pills">
        <div className="flex flex-wrap gap-2">
          <Pill tone="time">Sat, 22 Nov · 6:00 AM - 6:30 AM</Pill>
          <Pill tone="warn">Only 1 seat</Pill>
          <Pill tone="female">Females only</Pill>
          <Pill>Cost shared</Pill>
          <Pill tone="host">You are hosting</Pill>
        </div>
        <div className="flex gap-2">
          <StatusPill status="pending" />
          <StatusPill status="accepted" />
          <StatusPill status="declined" />
        </div>
      </Section>

      <Section title="Avatars">
        <div className="flex items-center gap-4">
          <Avatar name="Pranav" />
          <AvatarStack names={['Rohan S', 'Aditi M', 'Meera N', 'Kabir J', 'Sana K']} />
        </div>
      </Section>

      <Section title="Card">
        <Card className="p-4">Soft card on a gray page</Card>
      </Section>

      <Section title="Controls">
        <Switch
          label="Females only"
          description="Only women can request to join."
          checked={on}
          onCheckedChange={setOn}
        />
        <Stepper label="seats" value={seats} min={1} max={3} onChange={setSeats} />
        <SegmentedControl
          label="Requests"
          value={seg}
          onChange={setSeg}
          options={[
            { value: 'sent', label: 'Sent' },
            { value: 'received', label: 'Received' },
          ]}
        />
      </Section>

      <Section title="Overlays">
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={() => setSheet(true)}>
            Open sheet
          </Button>
          <Button variant="secondary" onClick={() => toast('Link copied')}>
            Show toast
          </Button>
          <Menu
            label="Trip actions"
            items={[
              { label: 'Add to Calendar', onSelect: () => toast('Added to calendar') },
              { label: 'Mute Notifications', onSelect: () => toast('Muted') },
            ]}
          />
        </div>
        <Sheet open={sheet} onOpenChange={setSheet} title="Select date" size="half">
          <p className="text-muted pb-6">Sheet content goes here.</p>
        </Sheet>
      </Section>

      <Section title="Loading and empty">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-24 w-full" />
        <EmptyState
          title="No new requests"
          description="Requests from travellers will show up here."
        />
      </Section>
    </div>
  );
}
