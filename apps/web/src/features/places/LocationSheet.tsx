import type { Place } from '@yalla/api-client';
import { MapPin, X } from 'lucide-react';
import { useId, useState } from 'react';

import { Sheet } from '@/components/ui/Sheet';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { cn } from '@/lib/cn';

import { usePlaceSearch } from './api';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /**
   * Called with the chosen text; the sheet then closes. `place` is set for a suggestion and
   * missing for "Current location", which has no place yet.
   */
  onSelect: (value: string, place?: Place) => void;
  /** Offer "Current location". Off where a real place is required, e.g. posting a trip. */
  allowCurrent?: boolean;
};

/** Value used when the user picks their GPS position (spec 8.1). */
export const CURRENT_LOCATION = 'Current location';

/** Location sheet (spec 8.1): type a place, pick a suggestion. */
export function LocationSheet({ open, onOpenChange, onSelect, allowCurrent = true }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="Location">
      {/* Mounted only while open, so the field starts empty every time. */}
      <LocationForm
        allowCurrent={allowCurrent}
        onPick={(value, place) => {
          onSelect(value, place);
          onOpenChange(false);
        }}
      />
    </Sheet>
  );
}

function LocationForm({
  onPick,
  allowCurrent,
}: {
  onPick: (value: string, place?: Place) => void;
  allowCurrent: boolean;
}) {
  const [text, setText] = useState('');
  const id = useId();
  const typed = text.trim().length > 0;
  const { data, isPending, isError } = usePlaceSearch(useDebouncedValue(text, 250));

  return (
    <div className="flex flex-col gap-4 pt-2">
      <div className="relative">
        <label
          htmlFor={id}
          className={cn(
            'bg-surface text-muted pointer-events-none absolute left-3 px-1 transition-all',
            typed ? '-top-2.5 text-xs' : 'top-3.5 text-base',
          )}
        >
          Location
        </label>
        <input
          id={id}
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoComplete="off"
          className="border-line focus:border-brand h-[52px] w-full rounded-[14px] border px-4 pr-12 text-base outline-none"
        />
        {typed && (
          <button
            type="button"
            aria-label="Clear"
            onClick={() => setText('')}
            className="absolute top-0.5 right-0.5 flex size-12 items-center justify-center"
          >
            <X aria-hidden="true" className="text-muted size-5" />
          </button>
        )}
      </div>

      {allowCurrent ? (
        <button
          type="button"
          onClick={() => onPick(CURRENT_LOCATION)}
          className="flex min-h-12 items-center gap-3 text-left"
        >
          <MapPin aria-hidden="true" className="text-brand size-6" />
          <span className="text-time-pill text-[17px] font-bold">Current location using GPS</span>
        </button>
      ) : null}

      {typed && (
        <section aria-labelledby={`${id}-sugg`}>
          <h3 id={`${id}-sugg`} className="font-display mb-1 text-[15px] font-semibold">
            Suggestions
          </h3>
          {isPending ? null : isError ? (
            <p className="text-muted py-3 text-sm">Could not load places. Try again.</p>
          ) : data.length === 0 ? (
            <p className="text-muted py-3 text-sm">No matches. Try another place name.</p>
          ) : (
            <ul>
              {data.map((place) => (
                <li key={place.id}>
                  <button
                    type="button"
                    onClick={() => onPick(place.name, place)}
                    className="flex min-h-14 w-full flex-col justify-center py-2 text-left"
                  >
                    <span className="text-[17px]">{place.name}</span>
                    <span className="text-subtle truncate text-[13px]">{place.address}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="text-subtle mt-3 text-xs">© OpenStreetMap contributors</p>
        </section>
      )}
    </div>
  );
}
