import { fromStartMin, toStartMin, windowText } from '@yalla/shared';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { colors, radius } from '../theme';
import { Icon } from './Icon';
import { Segmented } from './Segmented';
import { Sheet } from './Sheet';
import { Text } from './Text';
import { Button } from './ui';

export type Departure = { startMin: number; windowMin: 15 | 30 };

type Props = {
  open: boolean;
  /** `filter` is for the Trips list: no window choice. */
  mode?: 'post' | 'filter';
  value: Departure | null;
  onClose: () => void;
  onDone: (departure: Departure) => void;
};

const WINDOWS = [
  { value: 15, label: '15 min' },
  { value: 30, label: '30 min' },
] as const;

/** Departure time and window (spec 8.3). */
export function DepartureSheet({ open, mode = 'post', value, onClose, onDone }: Props) {
  return (
    <Sheet
      open={open}
      title={mode === 'filter' ? 'Filter by departure time' : 'Departure window'}
      onClose={onClose}
    >
      {open && (
        <Form
          mode={mode}
          value={value}
          onDone={(d) => {
            onDone(d);
            onClose();
          }}
        />
      )}
    </Sheet>
  );
}

function Form({ mode, value, onDone }: Pick<Props, 'mode' | 'value' | 'onDone'>) {
  const start = fromStartMin(value?.startMin ?? 18 * 60);
  const [hour, setHour] = useState(start.hour12);
  const [minute, setMinute] = useState(start.minute - (start.minute % 5));
  const [half, setHalf] = useState(start.meridiem);
  const [windowMin, setWindowMin] = useState<15 | 30>(value?.windowMin ?? 30);
  const startMin = toStartMin(hour, minute, half);
  const range = windowText(startMin, windowMin);
  const flip = () => setHalf((h) => (h === 'AM' ? 'PM' : 'AM'));
  return (
    <>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12 }}>
        <Wheel
          label="hour"
          value={String(hour)}
          onUp={() => setHour((h) => (h % 12) + 1)}
          onDown={() => setHour((h) => ((h + 10) % 12) + 1)}
        />
        <Wheel
          label="minutes"
          value={String(minute).padStart(2, '0')}
          onUp={() => setMinute((m) => (m + 5) % 60)}
          onDown={() => setMinute((m) => (m + 55) % 60)}
        />
        <Wheel label="AM or PM" value={half} onUp={flip} onDown={flip} />
      </View>
      {mode === 'post' && (
        <Segmented label="Window" options={WINDOWS} value={windowMin} onChange={setWindowMin} />
      )}
      <Text
        style={{
          padding: 14,
          borderRadius: radius.button,
          overflow: 'hidden',
          fontSize: 14,
          textAlign: 'center',
          color: colors.ink,
          backgroundColor: colors.surfaceGray,
        }}
      >
        {mode === 'filter'
          ? `Showing trips leaving within an hour of ${range}`
          : `Travellers should arrive within ${range}`}
      </Text>
      <Button title="Done" onPress={() => onDone({ startMin, windowMin })} />
    </>
  );
}

function Wheel({
  label,
  value,
  onUp,
  onDown,
}: {
  label: string;
  value: string;
  onUp: () => void;
  onDown: () => void;
}) {
  const arrow = { width: 72, height: 44, alignItems: 'center', justifyContent: 'center' } as const;
  return (
    <View style={{ alignItems: 'center' }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Increase ${label}`}
        onPress={onUp}
        style={arrow}
      >
        <Icon name="chevron-up" />
      </Pressable>
      <Text
        display
        accessibilityLabel={`${label} ${value}`}
        maxFontSizeMultiplier={1.2}
        style={{ fontSize: 34, color: colors.ink }}
      >
        {value}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Decrease ${label}`}
        onPress={onDown}
        style={arrow}
      >
        <Icon name="chevron-down" />
      </Pressable>
    </View>
  );
}
