import { Pressable, Text, View } from 'react-native';

import { colors } from '../theme';
import type { Point } from './PlacePicker';
import { styles } from './ui';

type Props = { label: string; value: Point | null; onPress: () => void; onClear?: () => void };

/** Tappable field showing a picked place. */
export function PointField({ label, value, onPress, onClear }: Props) {
  return (
    <View style={[styles.input, { flexDirection: 'row', alignItems: 'center', padding: 0 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={value ? `${label}: ${value.name}` : label}
        onPress={onPress}
        style={{ flex: 1, minHeight: 48, justifyContent: 'center', paddingHorizontal: 12 }}
      >
        <Text
          numberOfLines={1}
          style={{ fontSize: 16, color: value ? colors.text : colors.textMuted }}
        >
          {value?.name ?? label}
        </Text>
      </Pressable>
      {value && onClear && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Clear ${label}`}
          onPress={onClear}
          style={{ width: 44, height: 48, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text style={{ fontSize: 18, color: colors.textMuted }}>×</Text>
        </Pressable>
      )}
    </View>
  );
}
