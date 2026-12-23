import { avatarColor, initial } from '@yalla/shared';
import { View } from 'react-native';

import { colors } from '../theme';
import { Text } from './Text';

type Props = {
  name: string;
  size?: number;
  /** Your own avatar is green, as in the header. */
  own?: boolean;
  /** White edge, for avatars that overlap. */
  ring?: boolean;
};

/** Coloured circle with the first letter. The same person has the same colour everywhere. */
export function Avatar({ name, size = 44, own, ring }: Props) {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={name || 'Traveller'}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: own ? colors.brandTint : avatarColor(name),
        borderWidth: ring ? 2 : 0,
        borderColor: colors.surface,
      }}
    >
      <Text
        display
        maxFontSizeMultiplier={1}
        style={{ color: own ? colors.brandDeep : colors.brandInk, fontSize: size * 0.4 }}
      >
        {initial(name)}
      </Text>
    </View>
  );
}

/** Up to four overlapping avatars. */
export function AvatarStack({ people }: { people: { id: string; name: string }[] }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {people.slice(0, 4).map((p, i) => (
        <View key={p.id} style={{ marginLeft: i ? -8 : 0 }}>
          <Avatar name={p.name} size={32} ring />
        </View>
      ))}
    </View>
  );
}
