import { useState } from 'react';
import { useNavigate } from 'react-router';

import { BackHeader } from '@/components/layout/BackHeader';
import { toast } from '@/components/ui/Toaster';

import { useCreateTrip } from '../api';
import { MISSING_PRICE, PostBar } from '../components/PostBar';
import { TripFormFields } from '../components/TripFormFields';
import { initialForm, isComplete, toTripCreate, type PostTripForm } from '@yalla/shared';

export function PostTripPage() {
  const [form, setForm] = useState<PostTripForm>(initialForm);
  const [tried, setTried] = useState(false);
  const complete = isComplete(form);
  const navigate = useNavigate();
  const create = useCreateTrip();

  return (
    <div className="bg-surface-gray min-h-dvh">
      <BackHeader title="Post a Trip" />
      <TripFormFields form={form} setForm={setForm} />
      <PostBar
        showMissing={tried && !complete}
        missing={form.rideType === 'own_car' ? MISSING_PRICE : undefined}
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
    </div>
  );
}
