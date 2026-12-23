import { Text, TextInput } from 'react-native';

import { colors, radius } from '../theme';
import { ChoiceRow } from './ChoiceRow';
import { Card, styles } from './ui';

type Props = {
  price: string;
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

/** Price per seat, the car, and the one-time confirmation for drivers (YAL-076). */
export function OwnCarFields(p: Props) {
  return (
    <>
      <Card>
        <Text style={styles.title}>Price per seat (₹)</Text>
        <TextInput
          accessibilityLabel="Price per seat"
          keyboardType="number-pad"
          maxLength={5}
          value={p.price}
          onChangeText={(t) => p.onPrice(t.replace(/\D/g, ''))}
          style={input}
        />
        <Text style={styles.muted}>
          You decide the price; 0 means free. Riders pay you directly. Once someone has booked, you
          can only lower it.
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
