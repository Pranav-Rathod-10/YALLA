import { CalendarDays, Flag, MapPin } from 'lucide-react';
import { useState } from 'react';

import { BackHeader } from '@/components/layout/BackHeader';
import { DateSheet } from '@/components/ui/DateSheet';
import { fromIsoDate, longDay } from '@/lib/calendar';
import { LocationSheet } from '@/features/places/LocationSheet';

import { FormRow } from '../components/FormRow';
import { initialForm, type PostTripForm } from '../form';

type Field = 'to' | 'from';

export function PostTripPage() {
  const [form, setForm] = useState<PostTripForm>(initialForm);
  const [sheet, setSheet] = useState<Field | null>(null);
  const [dateOpen, setDateOpen] = useState(false);

  return (
    <div className="bg-surface-gray min-h-dvh">
      <BackHeader title="Post a Trip" />
      <div className="flex flex-col gap-3 px-[18px] pt-2 pb-32">
        <FormRow
          icon={Flag}
          label="Destination"
          value={form.to?.name}
          onClick={() => setSheet('to')}
        />
        <FormRow
          icon={MapPin}
          label="Starting from"
          value={form.from?.name}
          onClick={() => setSheet('from')}
        />
        <FormRow
          icon={CalendarDays}
          label="Date"
          value={form.date ? longDay(fromIsoDate(form.date)) : undefined}
          onClick={() => setDateOpen(true)}
        />
      </div>
      <DateSheet
        open={dateOpen}
        onOpenChange={setDateOpen}
        value={form.date}
        onDone={(date) => setForm((f) => ({ ...f, date }))}
      />
      <LocationSheet
        open={sheet !== null}
        onOpenChange={(open) => !open && setSheet(null)}
        onSelect={(_text, place) => {
          // "Current location" has no place to post with, so it leaves the field unset.
          if (sheet) setForm((f) => ({ ...f, [sheet]: place ?? null }));
        }}
      />
    </div>
  );
}
