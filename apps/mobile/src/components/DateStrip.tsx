import { Pressable, ScrollView, View } from 'react-native';

import { nextDays } from '../lib/days';
import { colors } from '../theme';
import { Text } from './Text';

type Props = { value: string | undefined; onChange: (date: string | undefined) => void };

/** The next 14 days. Tapping a day shows only its trips; tapping it again shows every day. */
export function DateStrip({ value, onChange }: Props) {
  const month = new Date().toLocaleDateString('en-GB', { month: 'short' }).toUpperCase();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View
        style={{
          width: 28,
          height: 58,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 10,
          backgroundColor: colors.brandTint,
        }}
      >
        <Text
          maxFontSizeMultiplier={1}
          numberOfLines={1}
          style={{
            width: 58,
            textAlign: 'center',
            transform: [{ rotate: '-90deg' }],
            fontSize: 12,
            letterSpacing: 1.5,
            fontWeight: '700',
            color: colors.brandDeep,
          }}
        >
          {month}
        </Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {nextDays(14).map((day) => {
          const on = day.date === value;
          return (
            <Pressable
              key={day.date}
              accessibilityRole="button"
              accessibilityLabel={`${day.label} ${day.num}`}
              accessibilityState={{ selected: on }}
              onPress={() => onChange(on ? undefined : day.date)}
              style={{ width: 50, alignItems: 'center', gap: 5, paddingVertical: 4 }}
            >
              <Text
                maxFontSizeMultiplier={1.2}
                style={{
                  fontSize: 12,
                  fontWeight: on ? '600' : '400',
                  color: on ? colors.ink : colors.muted,
                }}
              >
                {day.label}
              </Text>
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: on ? colors.brand : undefined,
                }}
              >
                <Text
                  display
                  maxFontSizeMultiplier={1.2}
                  style={{ fontSize: 15, color: on ? colors.brandInk : colors.ink }}
                >
                  {day.num}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
