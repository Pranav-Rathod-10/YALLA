import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Trip } from '@yalla/api-client';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { api, unwrap } from '../lib/api';
import { arrivalText, canStart, durationText } from '../lib/ride';
import { showError } from '../lib/toast';
import { Button, Card, styles } from './ui';

/** How long the ride takes, when it arrives, and Start ride for the host or co-host. */
export function RideCard({ trip, manages }: { trip: Trip; manages: boolean }) {
  const qc = useQueryClient();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  const start = useMutation({
    mutationFn: async () =>
      unwrap(
        await api.POST('/v1/trips/{trip_id}/start', { params: { path: { trip_id: trip.id } } }),
      ),
    onSuccess: (updated) => {
      qc.setQueryData(['trip', trip.id], updated);
      void qc.invalidateQueries({ queryKey: ['trips'] });
    },
    onError: showError,
  });
  const startable = manages && canStart(trip, now);
  const arrival = arrivalText(trip, now);
  if (trip.ride_minutes == null && trip.checkpoints.length === 0 && !startable) return null;
  return (
    <Card>
      {trip.ride_minutes != null && (
        <Text style={styles.title}>
          About {durationText(trip.ride_minutes)}
          {trip.distance_km != null ? ` · ${trip.distance_km} km` : ''}
        </Text>
      )}
      {arrival && <Text style={styles.muted}>{arrival}</Text>}
      {trip.checkpoints.length > 0 && (
        <Text style={[styles.muted, { marginTop: 4 }]}>
          Via {trip.checkpoints.map((c) => c.name).join(', ')}
        </Text>
      )}
      {trip.route_polyline != null && (
        <Text style={[styles.muted, { fontSize: 11, marginTop: 8 }]}>
          Route by OSRM, © OpenStreetMap contributors
        </Text>
      )}
      {startable && (
        <View style={{ marginTop: 12 }}>
          <Button title="Start ride" disabled={start.isPending} onPress={() => start.mutate()} />
        </View>
      )}
    </Card>
  );
}
