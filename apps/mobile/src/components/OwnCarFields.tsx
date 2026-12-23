import { TextInput } from 'react-native';

import { colors } from '../theme';
import { Text } from './Text';
import { Card, styles, SwitchRow } from './ui';

type Props = {
  price: string;
  onPrice: (price: string) => void;
  car: string;
  onCar: (car: string) => void;
  /** Undefined when the host confirmed on an earlier ride. */
  confirmed?: boolean;
  onConfirmed: (confirmed: boolean) => void;
};

const label = { fontSize: 16, fontWeight: '600', color: colors.ink } as const;

/** Price per seat, the car, and the one-time confirmation for drivers (YAL-076). */
export function OwnCarFields(p: Props) {
  return (
    <>
      <Card style={{ gap: 8 }}>
        <Text style={label}>Price per seat (₹)</Text>
        <TextInput
          accessibilityLabel="Price per seat"
          keyboardType="number-pad"
          maxLength={5}
          value={p.price}
          onChangeText={(t) => p.onPrice(t.replace(/\D/g, ''))}
          style={styles.input}
        />
        <Text style={styles.muted}>
          You decide the price; 0 means free. Riders pay you directly. Once someone has booked, you
          can only lower it.
        </Text>
      </Card>
      <Card style={{ gap: 8 }}>
        <Text style={label}>Your car</Text>
        <TextInput
          accessibilityLabel="Your car"
          placeholder="e.g. White Swift"
          placeholderTextColor={colors.subtle}
          maxLength={40}
          value={p.car}
          onChangeText={p.onCar}
          style={styles.input}
        />
      </Card>
      {p.confirmed !== undefined && (
        <Card>
          <SwitchRow
            label="I confirm"
            text="I have a valid driving licence, this is a private car, and its insurance covers passengers. We ask this once."
            value={p.confirmed}
            onChange={p.onConfirmed}
          />
        </Card>
      )}
    </>
  );
}
