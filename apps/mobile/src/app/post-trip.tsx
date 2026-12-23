import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Schemas } from '@yalla/api-client';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { CheckpointsField } from '../components/CheckpointsField';
import { ChoiceRow } from '../components/ChoiceRow';
import { PlacePicker, type Point } from '../components/PlacePicker';
import { PointField } from '../components/PointField';
import { Button, Card, Screen, styles } from '../components/ui';
import { api, unwrap } from '../lib/api';
import { nextDays, timeLabel, toClock } from '../lib/departure';
import { showError } from '../lib/toast';
import { colors } from '../theme';

const SEATS = [1, 2, 3].map((n) => ({ value: n, label: String(n) }));
const WINDOWS = ([15, 30] as const).map((n) => ({ value: n, label: `${n} min` }));
const JOINING: { value: Schemas['Joining']; label: string }[] = [
  { value: 'approval', label: 'Host approval' },
  { value: 'instant', label: 'Instant join' },
];
const YES_NO = [
  { value: false, label: 'No' },
  { value: true, label: 'Yes' },
];
const DAY = 24 * 60;

/** Post a Trip (spec 7.5). */
export default function PostTrip() {
  const qc = useQueryClient();
  const days = nextDays(30);
  const [from, setFrom] = useState<Point | null>(null);
  const [to, setTo] = useState<Point | null>(null);
  const [checkpoints, setCheckpoints] = useState<Point[]>([]);
  const [picking, setPicking] = useState<'from' | 'to' | null>(null);
  const [date, setDate] = useState(days[1]!.value);
  const [startMin, setStartMin] = useState(9 * 60);
  const [windowMin, setWindowMin] = useState<15 | 30>(30);
  const [seats, setSeats] = useState(2);
  const [joining, setJoining] = useState<Schemas['Joining']>('approval');
  const [femalesOnly, setFemalesOnly] = useState(false);
  const step = (by: number) => setStartMin((m) => (m + by + DAY) % DAY);

  const post = useMutation({
    mutationFn: async (ends: { from: string; to: string; toName: string }) =>
      unwrap(
        await api.POST('/v1/trips', {
          body: {
            from_place_id: ends.from,
            to_place_id: ends.to,
            checkpoint_ids: checkpoints.flatMap((c) => (c.place ? [c.place.id] : [])),
            depart_date: date,
            window_start: toClock(startMin),
            window_minutes: windowMin,
            passenger_seats: seats,
            joining,
            females_only: femalesOnly,
            cost_shared: true,
            title: `Trip to ${ends.toName}`.slice(0, 120),
            vehicle: 'Cab',
          },
        }),
      ),
    onSuccess: (trip) => {
      void qc.invalidateQueries({ queryKey: ['trips'] });
      router.replace(`/trip/${trip.id}`);
    },
    onError: showError,
  });
  const submit = () => {
    if (from?.place && to?.place) {
      post.mutate({ from: from.place.id, to: to.place.id, toName: to.name });
    }
  };

  return (
    <Screen>
      <ScrollView style={{ marginTop: 48 }} contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
          <Button title="←" variant="secondary" onPress={() => router.back()} />
          <Text style={[styles.h1, { marginBottom: 0 }]}>Post a trip</Text>
        </View>
        <PointField label="Starting from" value={from} onPress={() => setPicking('from')} />
        <PointField label="Destination" value={to} onPress={() => setPicking('to')} />
        {from && to && (
          <CheckpointsField from={from} to={to} value={checkpoints} onChange={setCheckpoints} />
        )}
        <ChoiceRow label="Date" scroll options={days} value={date} onChange={setDate} />
        <Card>
          <Text style={styles.muted}>Leaving from</Text>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginVertical: 8,
            }}
          >
            <Button title="− 1 h" variant="secondary" onPress={() => step(-60)} />
            <Button title="− 15" variant="secondary" onPress={() => step(-15)} />
            <Button title="+ 15" variant="secondary" onPress={() => step(15)} />
            <Button title="+ 1 h" variant="secondary" onPress={() => step(60)} />
          </View>
          <Text
            style={{ fontSize: 20, fontWeight: '600', color: colors.text, textAlign: 'center' }}
          >
            {timeLabel(startMin)} - {timeLabel((startMin + windowMin) % DAY)}
          </Text>
        </Card>
        <ChoiceRow
          label="Departure window"
          options={WINDOWS}
          value={windowMin}
          onChange={setWindowMin}
        />
        <ChoiceRow label="Seats for others" options={SEATS} value={seats} onChange={setSeats} />
        <ChoiceRow label="Joining" options={JOINING} value={joining} onChange={setJoining} />
        <ChoiceRow
          label="Females only"
          options={YES_NO}
          value={femalesOnly}
          onChange={setFemalesOnly}
        />
        <Button
          title={post.isPending ? 'Posting…' : 'Post trip'}
          disabled={!from?.place || !to?.place || post.isPending}
          onPress={submit}
        />
      </ScrollView>
      <PlacePicker
        title={picking === 'to' ? 'Destination' : 'Starting from'}
        open={picking !== null}
        onClose={() => setPicking(null)}
        onPick={(point) => (picking === 'to' ? setTo(point) : setFrom(point))}
      />
    </Screen>
  );
}
