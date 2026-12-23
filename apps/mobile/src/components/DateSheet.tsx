import { fromIsoDate, monthGrid, toIsoDate } from '@yalla/shared';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { colors } from '../theme';
import { IconButton } from './Header';
import { Sheet } from './Sheet';
import { Text } from './Text';

type Props = {
  open: boolean;
  value: string | null;
  onClose: () => void;
  onPick: (date: string) => void;
};

/** Month calendar. Days before today cannot be picked. */
export function DateSheet({ open, value, onClose, onPick }: Props) {
  return (
    <Sheet open={open} title="Date" onClose={onClose}>
      {open && (
        <Calendar
          value={value}
          onPick={(date) => {
            onPick(date);
            onClose();
          }}
        />
      )}
    </Sheet>
  );
}

const cell = { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' } as const;

function Calendar({ value, onPick }: Pick<Props, 'value' | 'onPick'>) {
  const today = toIsoDate(new Date());
  const [month, setMonth] = useState(() => {
    const d = value ? fromIsoDate(value) : new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const move = (by: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + by, 1));
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
        <IconButton icon="chevron-back" label="Previous month" onPress={() => move(-1)} />
        <Text
          display
          style={{ flex: 1, textAlign: 'center', fontSize: 17, color: colors.ink }}
          accessibilityLiveRegion="polite"
        >
          {month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
        </Text>
        <IconButton icon="chevron-forward" label="Next month" onPress={() => move(1)} />
      </View>
      <View style={{ flexDirection: 'row' }}>
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <View key={d} style={[cell, { height: 28 }]}>
            <Text style={{ fontSize: 12, color: colors.muted }}>{d}</Text>
          </View>
        ))}
      </View>
      {monthGrid(month.getFullYear(), month.getMonth()).map((week, w) => (
        <View key={w} style={{ flexDirection: 'row' }}>
          {week.map((day, i) => {
            if (!day) return <View key={i} style={cell} />;
            const iso = toIsoDate(day);
            const on = iso === value;
            const past = iso < today;
            return (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityLabel={day.toLocaleDateString('en-GB', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                })}
                accessibilityState={{ selected: on, disabled: past }}
                disabled={past}
                onPress={() => onPick(iso)}
                style={cell}
              >
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: on ? colors.brand : undefined,
                    borderWidth: iso === today && !on ? 1 : 0,
                    borderColor: colors.brand,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 16,
                      color: on ? colors.brandInk : past ? '#b9beba' : colors.ink,
                    }}
                  >
                    {day.getDate()}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
