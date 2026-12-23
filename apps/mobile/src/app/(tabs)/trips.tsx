import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Text } from 'react-native';

import { ChoiceRow } from '../../components/ChoiceRow';
import { PlacePicker, type Point } from '../../components/PlacePicker';
import { PointField } from '../../components/PointField';
import { TripCard } from '../../components/TripCard';
import { Button, Screen, styles } from '../../components/ui';
import { api, unwrap } from '../../lib/api';

// Auto: the API picks a few km in a city and more between cities.
const RADII = [
  { value: 0, label: 'Auto' },
  ...[1, 3, 5, 10, 25].map((km) => ({ value: km, label: `${km} km` })),
];

/** Trips near where you are and near where you are going, each with its own radius. */
export default function Trips() {
  const [from, setFrom] = useState<Point | null>(null);
  const [to, setTo] = useState<Point | null>(null);
  const [fromKm, setFromKm] = useState(0);
  const [toKm, setToKm] = useState(0);
  const [picking, setPicking] = useState<'from' | 'to' | null>(null);
  const query = {
    from_place_id: from?.place?.id,
    from_near: from?.near,
    from_radius_km: (from && fromKm) || undefined,
    to_place_id: to?.place?.id,
    to_near: to?.near,
    to_radius_km: (to && toKm) || undefined,
  };
  const trips = useQuery({
    queryKey: ['trips', query],
    queryFn: async () => unwrap(await api.GET('/v1/trips', { params: { query } })),
  });

  return (
    <Screen>
      <FlatList
        style={{ marginTop: 48 }}
        data={trips.data ?? []}
        keyExtractor={(t) => t.id}
        refreshing={trips.isRefetching}
        onRefresh={() => void trips.refetch()}
        ListHeaderComponent={
          <>
            <Text style={styles.h1}>Explore all trips</Text>
            <PointField
              label="Start point"
              value={from}
              onPress={() => setPicking('from')}
              onClear={() => setFrom(null)}
            />
            {from && (
              <ChoiceRow label="Start within" options={RADII} value={fromKm} onChange={setFromKm} />
            )}
            <PointField
              label="Destination"
              value={to}
              onPress={() => setPicking('to')}
              onClear={() => setTo(null)}
            />
            {to && <ChoiceRow label="End within" options={RADII} value={toKm} onChange={setToKm} />}
          </>
        }
        renderItem={({ item }) => (
          <TripCard trip={item} onPress={() => router.push(`/trip/${item.id}`)} />
        )}
        ListEmptyComponent={
          trips.isError ? (
            <>
              <Text style={[styles.muted, { marginBottom: 12 }]}>
                Could not load trips. Check your connection.
              </Text>
              <Button title="Try again" onPress={() => void trips.refetch()} />
            </>
          ) : (
            <Text style={styles.muted}>
              {trips.isPending
                ? 'Loading…'
                : 'No trips match these filters. Widen the radius or clear a filter to see more.'}
            </Text>
          )
        }
      />
      <PlacePicker
        title={picking === 'to' ? 'Destination' : 'Start point'}
        open={picking !== null}
        allowCurrent
        onClose={() => setPicking(null)}
        onPick={(point) => (picking === 'to' ? setTo(point) : setFrom(point))}
      />
    </Screen>
  );
}
