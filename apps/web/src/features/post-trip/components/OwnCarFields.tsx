import { useEffect } from 'react';

import { Card } from '@/components/ui/Card';
import { Switch } from '@/components/ui/Switch';
import { useMe } from '@/features/profile/api';
import { useRoutePreview } from '@/features/routes/api';

import type { PostTripForm } from '../form';

type Props = { form: PostTripForm; onChange: (patch: Partial<PostTripForm>) => void };

const inputClass = 'border-line bg-surface min-h-12 w-full rounded-[12px] border px-3 text-base';

/** Price per seat, the car, and the one-time confirmation for drivers (YAL-076). */
export function OwnCarFields({ form, onChange }: Props) {
  const { data: me } = useMe();
  const { data: route, isPlaceholderData } = useRoutePreview(
    form.from?.id,
    form.to?.id,
    form.checkpoints.map((c) => c.id),
    form.seats,
  );
  const fair = route && !isPlaceholderData ? route : undefined;

  // Until the host types a price, it follows the route and the seats.
  useEffect(() => {
    if (form.priceAuto && fair && form.price !== fair.suggested_price) {
      onChange({ price: fair.suggested_price });
    }
  }, [fair, form.price, form.priceAuto, onChange]);

  const tooHigh = fair && form.price !== null && form.price > fair.max_price;
  return (
    <>
      <Card variant="outlined" className="flex flex-col gap-2 p-4">
        <label htmlFor="price" className="text-base font-semibold">
          Price per seat
        </label>
        <div className="relative">
          <span
            aria-hidden="true"
            className="text-muted absolute inset-y-0 left-3 flex items-center"
          >
            ₹
          </span>
          <input
            id="price"
            inputMode="numeric"
            autoComplete="off"
            maxLength={5}
            value={form.price ?? ''}
            aria-invalid={Boolean(tooHigh)}
            aria-describedby="price-help"
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '');
              onChange({ priceAuto: false, price: digits ? Number(digits) : null });
            }}
            className={`${inputClass} pl-8`}
          />
        </div>
        <p id="price-help" className={tooHigh ? 'text-danger text-sm' : 'text-muted text-sm'}>
          {fair
            ? tooHigh
              ? `The most you can ask on this ride is ₹${fair.max_price} per seat.`
              : `Fair price ₹${fair.suggested_price}, at most ₹${fair.max_price}.`
            : 'Pick both places to see a fair price.'}{' '}
          Riders pay you directly. You can cover part of your costs, not make a profit.
        </p>
      </Card>
      <Card variant="outlined" className="flex flex-col gap-2 p-4">
        <label htmlFor="car" className="text-base font-semibold">
          Your car
        </label>
        <input
          id="car"
          maxLength={40}
          placeholder="e.g. White Swift"
          value={form.car}
          onChange={(e) => onChange({ car: e.target.value })}
          className={inputClass}
        />
        <p className="text-muted text-sm">Helps riders find you at the pickup.</p>
      </Card>
      {me && !me.car_confirmed_at ? (
        <Card variant="outlined" className="p-4">
          <Switch
            label="I can drive others"
            checked={form.carConfirmed}
            onCheckedChange={(carConfirmed) => onChange({ carConfirmed })}
            description="I have a valid driving licence, this is a private car, and its insurance covers passengers. We ask this once."
          />
        </Card>
      ) : null}
    </>
  );
}
