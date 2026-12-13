import { CalendarDays, Clock, Flag, MapPin } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';

import { toast } from '@/components/ui/Toaster';
import { BackHeader } from '@/components/layout/BackHeader';
import { DateSheet } from '@/components/ui/DateSheet';
import { DepartureSheet } from '@/components/ui/DepartureSheet';
import { windowText } from '@/lib/departure';
import { fromIsoDate, longDay } from '@/lib/calendar';
import { LocationSheet } from '@/features/places/LocationSheet';

import { FormRow } from '../components/FormRow';
import { PostBar } from '../components/PostBar';
import { JoiningField } from '../components/JoiningField';
import { OptionsCards } from '../components/OptionsCards';
import { SeatsField } from '../components/SeatsField';
import { useCreateTrip } from '../api';
import { initialForm, isComplete, toTripCreate, type PostTripForm } from '../form';

export function PostTripPage() {
  const [form, setForm] = useState<PostTripForm>(initialForm);
  const [toOpen, setToOpen] = useState(false);
  const [fromOpen, setFromOpen] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [timeOpen, setTimeOpen] = useState(false);
  const [tried, setTried] = useState(false);
  const complete = isComplete(form);
  const navigate = useNavigate();
  const create = useCreateTrip();

  return (
    <div className="bg-surface-gray min-h-dvh">
      <BackHeader title="Post a Trip" />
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
      <PostBar
        showMissing={tried && !complete}
        busy={create.isPending}
        onPost={() => {
          setTried(true);
          const body = toTripCreate(form);
          if (!body) return;
          create.mutate(body, {
            onSuccess: () => {
              toast('Trip posted');
              void navigate('/trips', { replace: true });
            },
          });
        }}
      />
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
      {/* "Current location" has no place to post with, so it leaves the field unset. */}
      <LocationSheet
        open={toOpen}
        onOpenChange={setToOpen}
        onSelect={(_text, place) => setForm((f) => ({ ...f, to: place ?? null }))}
      />
      <LocationSheet
        open={fromOpen}
        onOpenChange={setFromOpen}
        onSelect={(_text, place) => setForm((f) => ({ ...f, from: place ?? null }))}
      />
    </div>
  );
}
