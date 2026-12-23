import { useQuery } from '@tanstack/react-query';
import { Text, TextInput } from 'react-native';

import { api, unwrap } from '../lib/api';
import { colors, radius } from '../theme';
import { ChoiceRow } from './ChoiceRow';
import { Card, styles } from './ui';

type Props = {
  /** Place ids from start to end, with checkpoints between. Empty until both ends are picked. */
  stops: string[];
  seats: number;
  /** What the host typed; null means the fair price. */
  price: string | null;
  onPrice: (price: string) => void;
  car: string;
  onCar: (car: string) => void;
  /** Undefined when the host confirmed on an earlier ride. */
  confirmed?: boolean;
  onConfirmed: (confirmed: boolean) => void;
};

const input = {
  borderWidth: 1,
  borderColor: colors.line,
  borderRadius: radius.card,
  paddingHorizontal: 12,
  minHeight: 48,
  fontSize: 16,
  color: colors.text,
  marginVertical: 8,
} as const;

/** Fair price for the route, or undefined until it is known. */
export function useFairPrice(stops: string[], seats: number) {
  return useQuery({
    queryKey: ['route', seats, ...stops],
    enabled: stops.length > 1,
    staleTime: Infinity,
    retry: false,
    queryFn: async () =>
      unwrap(
        await api.POST('/v1/routes/preview', {
          body: {
            from_place_id: stops[0]!,
            to_place_id: stops[stops.length - 1]!,
            checkpoint_ids: stops.slice(1, -1),
            seats,
          },
        }),
      ),
  }).data;
}

/** Price per seat, the car, and the one-time confirmation for drivers (YAL-076). */
export function OwnCarFields(p: Props) {
  const fair = useFairPrice(p.stops, p.seats);
  const value = p.price ?? (fair ? String(fair.suggested_price) : '');
  const tooHigh = fair != null && Number(value) > fair.max_price;
  return (
    <>
      <Card>
        <Text style={styles.title}>Price per seat (₹)</Text>
        <TextInput
          accessibilityLabel="Price per seat"
          keyboardType="number-pad"
          maxLength={5}
          value={value}
          onChangeText={(t) => p.onPrice(t.replace(/\D/g, ''))}
          style={input}
        />
        <Text style={[styles.muted, tooHigh && { color: colors.danger }]}>
          {fair
            ? tooHigh
              ? `The most you can ask on this ride is ₹${fair.max_price} per seat.`
              : `Fair price ₹${fair.suggested_price}, at most ₹${fair.max_price}.`
            : 'Pick both places to see a fair price.'}{' '}
          Riders pay you directly. You can cover part of your costs, not make a profit.
        </Text>
      </Card>
      <Card>
        <Text style={styles.title}>Your car</Text>
        <TextInput
          accessibilityLabel="Your car"
          placeholder="e.g. White Swift"
          placeholderTextColor={colors.textMuted}
          maxLength={40}
          value={p.car}
          onChangeText={p.onCar}
          style={input}
        />
      </Card>
      {p.confirmed !== undefined && (
        <Card>
          <Text style={[styles.muted, { marginBottom: 8 }]}>
            I have a valid driving licence, this is a private car, and its insurance covers
            passengers. We ask this once.
          </Text>
          <ChoiceRow
            options={[
              { value: false, label: 'Not yet' },
              { value: true, label: 'I confirm' },
            ]}
            value={p.confirmed}
            onChange={p.onConfirmed}
          />
        </Card>
      )}
    </>
  );
}
