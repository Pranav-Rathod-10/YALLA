import { Pressable, ScrollView, Text, View } from 'react-native';

import { colors, radius } from '../theme';

type Props<T> = {
  label?: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /** Scroll sideways instead of sharing the width; for many options. */
  scroll?: boolean;
};

/** A row of pills where exactly one is selected. */
export function ChoiceRow<T extends string | number | boolean>(props: Props<T>) {
  const { label, options, value, onChange, scroll } = props;
  const pills = (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={{ flexDirection: 'row', gap: 6 }}
    >
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            accessibilityRole="radio"
            accessibilityLabel={label ? `${label} ${o.label}` : o.label}
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(o.value)}
            style={{
              flex: scroll ? undefined : 1,
              paddingHorizontal: scroll ? 16 : 0,
              minHeight: 44,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: radius.pill,
              borderWidth: 1,
              borderColor: selected ? colors.brand : colors.line,
              backgroundColor: selected ? colors.brand : colors.surface,
            }}
          >
            <Text
              numberOfLines={1}
              style={{ color: selected ? colors.brandInk : colors.text, fontWeight: '600' }}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
  return (
    <View style={{ marginBottom: 12 }}>
      {label && (
        <Text style={{ color: colors.textMuted, fontSize: 13, fontWeight: '600', marginBottom: 6 }}>
          {label}
        </Text>
      )}
      {scroll ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {pills}
        </ScrollView>
      ) : (
        pills
      )}
    </View>
  );
}
