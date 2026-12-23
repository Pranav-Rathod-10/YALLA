import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Text } from 'react-native';

import { api, unwrap } from '../lib/api';
import { durationText } from '../lib/ride';
import { PlacePicker, type Point } from './PlacePicker';
import { PointField } from './PointField';
import { Button, Card, styles } from './ui';

/** Matches the API's `max_checkpoints`. */
const MAX_CHECKPOINTS = 5;

type Props = { from: Point; to: Point; value: Point[]; onChange: (points: Point[]) => void };

/** The fastest route, and places the host wants to drive through, in order. */
export function CheckpointsField({ from, to, value, onChange }: Props) {
  // Which checkpoint is being picked; `value.length` adds a new one.
  const [at, setAt] = useState<number | null>(null);
  const ids = [from, ...value, to].map((p) => p.place?.id ?? '');
  const { data: route, isError } = useQuery({
    queryKey: ['route', 2, ...ids],
    enabled: ids.every(Boolean) && ids[0] !== ids.at(-1),
    placeholderData: keepPreviousData,
    staleTime: Infinity,
    retry: false,
    queryFn: async () =>
      unwrap(
        await api.POST('/v1/routes/preview', {
          body: {
            from_place_id: ids[0]!,
            to_place_id: ids.at(-1)!,
            checkpoint_ids: ids.slice(1, -1),
            seats: 2, // only matters for the price, which own cars ask for themselves
          },
        }),
      ),
  });
  return (
    <Card>
      <Text style={styles.title}>
        {route ? `About ${durationText(route.ride_minutes)} · ${route.distance_km} km` : 'Route'}
      </Text>
      <Text style={[styles.muted, { marginBottom: 8 }]}>
        {isError
          ? 'We could not work out the route. You can still post the trip.'
          : 'Add checkpoints if you drive a certain way. People near them can find your trip too.'}
      </Text>
      {value.map((point, i) => (
        <PointField
          key={point.place?.id}
          label={`Checkpoint ${i + 1}`}
          value={point}
          onPress={() => setAt(i)}
          onClear={() => onChange(value.filter((p) => p !== point))}
        />
      ))}
      {value.length < MAX_CHECKPOINTS && (
        <Button title="Add checkpoint" variant="secondary" onPress={() => setAt(value.length)} />
      )}
      <PlacePicker
        title="Checkpoint"
        open={at !== null}
        onClose={() => setAt(null)}
        onPick={(point) => {
          if (at === null || !point.place || ids.includes(point.place.id)) return;
          onChange([...value.slice(0, at), point, ...value.slice(at + 1)]);
        }}
      />
    </Card>
  );
}
