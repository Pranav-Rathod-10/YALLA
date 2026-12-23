import { CalendarDays, Clock, Flag, MapPin } from 'lucide-react';
import { useState, type Dispatch, type SetStateAction } from 'react';

import { DateSheet } from '@/components/ui/DateSheet';
import { DepartureSheet } from '@/components/ui/DepartureSheet';
import { LocationSheet } from '@/features/places/LocationSheet';
import { fromIsoDate, longDay } from '@/lib/calendar';
import { windowText } from '@/lib/departure';

import type { PostTripForm } from '../form';
import { CheckpointsField } from './CheckpointsField';
import { FormRow } from './FormRow';
import { JoiningField } from './JoiningField';
import { OptionsCards } from './OptionsCards';
import { SeatsField } from './SeatsField';

type Props = {
  form: PostTripForm;
  setForm: Dispatch<SetStateAction<PostTripForm>>;
};

/** The trip form shared by Post a Trip and Edit Trip (spec 7.5, 7.13). */
export function TripFormFields({ form, setForm }: Props) {
  const [toOpen, setToOpen] = useState(false);
  const [fromOpen, setFromOpen] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [timeOpen, setTimeOpen] = useState(false);

  return (
    <>
      <div className="flex flex-col gap-3 px-[18px] pt-2 pb-32">
        <FormRow
          icon={Flag}
          label="Destination"
          value={form.to?.name}
          onClick={() => setToOpen(true)}
        />
        <FormRow
          icon={MapPin}
          label="Starting from"
          value={form.from?.name}
          onClick={() => setFromOpen(true)}
        />
        <FormRow
          icon={CalendarDays}
          label="Date"
          value={form.date ? longDay(fromIsoDate(form.date)) : undefined}
          onClick={() => setDateOpen(true)}
        />
        <FormRow
          icon={Clock}
          label="Departure time"
          value={
            form.departure
              ? windowText(form.departure.startMin, form.departure.windowMin)
              : undefined
          }
          onClick={() => setTimeOpen(true)}
        />
        {form.from && form.to ? (
          <CheckpointsField
            from={form.from}
            to={form.to}
            value={form.checkpoints}
            onChange={(checkpoints) => setForm((f) => ({ ...f, checkpoints }))}
          />
        ) : null}
        <SeatsField value={form.seats} onChange={(seats) => setForm((f) => ({ ...f, seats }))} />
        <JoiningField
          value={form.joining}
          onChange={(joining) => setForm((f) => ({ ...f, joining }))}
        />
        <OptionsCards
          femalesOnly={form.femalesOnly}
          shareCost={form.shareCost}
          onFemalesOnly={(femalesOnly) => setForm((f) => ({ ...f, femalesOnly }))}
          onShareCost={(shareCost) => setForm((f) => ({ ...f, shareCost }))}
        />
      </div>
      <DepartureSheet
        open={timeOpen}
        onOpenChange={setTimeOpen}
        initialStartMin={form.departure?.startMin}
        initialWindowMin={form.departure?.windowMin}
        onDone={(d) =>
          setForm((f) => ({ ...f, departure: { startMin: d.startMin, windowMin: d.windowMin } }))
        }
      />
      <DateSheet
        open={dateOpen}
        onOpenChange={setDateOpen}
        value={form.date}
        onDone={(date) => setForm((f) => ({ ...f, date }))}
      />
      {/* A trip needs a real place, so GPS "Current location" is not offered here. */}
      <LocationSheet
        open={toOpen}
        onOpenChange={setToOpen}
        allowCurrent={false}
        onSelect={(_text, place) => setForm((f) => ({ ...f, to: place ?? null }))}
      />
      <LocationSheet
        open={fromOpen}
        onOpenChange={setFromOpen}
        allowCurrent={false}
        onSelect={(_text, place) => setForm((f) => ({ ...f, from: place ?? null }))}
      />
    </>
  );
}
