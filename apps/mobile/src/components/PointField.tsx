import { Pressable, View } from 'react-native';

import { colors } from '../theme';
import type { Point } from './PlacePicker';
import { Icon } from './Icon';
import { Text } from './Text';
import { styles } from './ui';

type Props = { label: string; value: Point | null; onPress: () => void; onClear?: () => void };

/** Tappable field showing a picked place. */
export function PointField({ label, value, onPress, onClear }: Props) {
  return (
    <View
      style={[
        styles.input,
        { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 0, paddingVertical: 0 },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={value ? `${label}: ${value.name}` : label}
        onPress={onPress}
        style={{ flex: 1, minHeight: 48, justifyContent: 'center', paddingHorizontal: 12 }}
      >
        <Text numberOfLines={1} style={{ fontSize: 16, color: value ? colors.ink : colors.muted }}>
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
          <Icon name="close" size={18} color={colors.muted} />
        </Pressable>
      )}
    </View>
  );
}
