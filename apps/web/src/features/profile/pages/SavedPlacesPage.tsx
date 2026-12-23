import { Plus, X } from 'lucide-react';
import { useState } from 'react';

import { BackHeader } from '@/components/layout/BackHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { LocationSheet } from '@/features/places/LocationSheet';

import { useChangeSavedPlace, useSavedPlaces } from '../api';

const ALWAYS = ['home', 'work'];
const title = (label: string) => label.charAt(0).toUpperCase() + label.slice(1);

/** Home, work and other named places. AI assistants use them too: "from my home". */
export function SavedPlacesPage() {
  const { data, isPending, isError, refetch } = useSavedPlaces();
  const change = useChangeSavedPlace();
  const [picking, setPicking] = useState<string | null>(null);
  const [name, setName] = useState('');
  const others = (data ?? []).map((s) => s.label).filter((l) => !ALWAYS.includes(l));

  return (
    <div className="bg-surface-gray min-h-dvh pb-10">
      <BackHeader title="Saved places" centered />
      <div className="flex flex-col gap-4 px-[18px] pt-2">
        <p className="text-muted text-sm">
          Name the places you travel between. An AI assistant you connect understands them too, like
          “from my home”.
        </p>
        {isPending ? (
          <Skeleton className="h-40 rounded-[18px]" />
        ) : isError ? (
          <EmptyState
            title="Could not load your places"
            description="Check your connection and try again."
            action={<Button onClick={() => void refetch()}>Try again</Button>}
          />
        ) : (
          <>
            <Card>
              <ul className="divide-line divide-y">
                {[...ALWAYS, ...others].map((label) => {
                  const place = data.find((s) => s.label === label)?.place;
                  return (
                    <li key={label} className="flex min-h-16 items-center">
                      <button
                        type="button"
                        onClick={() => setPicking(label)}
                        className="min-w-0 flex-1 px-4 py-2 text-left"
                      >
                        <span className="block text-base font-semibold">{title(label)}</span>
                        <span className="text-muted block truncate text-sm">
                          {place?.address ?? 'Add a place'}
                        </span>
                      </button>
                      {place ? (
                        <button
                          type="button"
                          aria-label={`Remove ${label}`}
                          disabled={change.isPending}
                          onClick={() => change.mutate({ label, placeId: null })}
                          className="flex size-12 items-center justify-center"
                        >
                          <X aria-hidden="true" className="text-muted size-5" />
                        </button>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </Card>
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (name.trim()) setPicking(name.trim());
              }}
            >
              <input
                aria-label="Name of another place"
                placeholder="Another place, e.g. gym"
                maxLength={40}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="border-line bg-surface min-h-12 min-w-0 flex-1 rounded-[14px] border px-3 text-base"
              />
              <Button type="submit" variant="secondary" disabled={!name.trim()}>
                <Plus aria-hidden="true" className="size-5" />
                Add
              </Button>
            </form>
          </>
        )}
      </div>
      <LocationSheet
        open={picking !== null}
        onOpenChange={(open) => !open && setPicking(null)}
        allowCurrent={false}
        onSelect={(_text, place) => {
          if (!place || picking === null) return;
          change.mutate({ label: picking, placeId: place.id }, { onSuccess: () => setName('') });
        }}
      />
    </div>
  );
}
