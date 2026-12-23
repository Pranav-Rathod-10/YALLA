import { cityLabel } from '@yalla/shared';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAlerts, useMe } from '../lib/queries';
import { colors, space } from '../theme';
import { Avatar } from './Avatar';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Small round icon button. */
export function IconButton({
  icon,
  label,
  onPress,
  dark,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  dark?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 38,
        height: 38,
        borderRadius: 19,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: dark ? 'rgba(255,255,255,0.12)' : colors.surface,
        borderWidth: dark ? 0 : 1,
        borderColor: colors.line,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Icon name={icon} size={20} color={dark ? colors.brandInk : colors.ink} />
    </Pressable>
  );
}

export const BackButton = ({ dark }: { dark?: boolean }) => (
  <IconButton icon="chevron-back" label="Back" onPress={goBack} dark={dark} />
);

type BackHeaderProps = { title: string; subtitle?: string; right?: ReactNode };

/** Small back button at the top left, then the title. */
export function BackHeader({ title, subtitle, right }: BackHeaderProps) {
  const { top } = useSafeAreaInsets();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingTop: top + 6,
        paddingBottom: 10,
        paddingHorizontal: space.screen,
        borderBottomWidth: 1,
        borderColor: colors.line,
        backgroundColor: colors.surfaceGray,
      }}
    >
      <BackButton />
      <View style={{ flex: 1 }}>
        <Text
          display
          accessibilityRole="header"
          numberOfLines={1}
          style={{ fontSize: 18, fontWeight: '600', color: colors.ink }}
        >
          {title}
        </Text>
        {subtitle && (
          <Text style={{ fontSize: 14, fontWeight: '500', color: colors.brandDeep }}>
            {subtitle}
          </Text>
        )}
      </View>
      {right}
    </View>
  );
}

/** Header of the four tabs: your avatar (opens Profile), name, city, and the alerts bell. */
export function AppHeader() {
  const { top } = useSafeAreaInsets();
  const { data: me } = useMe();
  const { data: alerts } = useAlerts();
  const unread = alerts?.some((a) => a.read_at === null) ?? false;
  const name = me?.name.trim() ?? '';
  const city = cityLabel(me?.home_place);
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingTop: top + 8,
        paddingBottom: 12,
        paddingHorizontal: space.screen,
        backgroundColor: colors.surface,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Profile"
        onPress={() => router.push('/profile')}
      >
        <Avatar name={name} own />
      </Pressable>
      <View style={{ flex: 1 }}>
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          style={{ fontSize: 19, fontWeight: '600', color: colors.ink }}
        >
          {me ? `Hey ${name.split(/\s+/)[0] || 'there'}!` : ' '}
        </Text>
        {me && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={city ? `Home base: ${city}` : 'Set your home base'}
            hitSlop={8}
            onPress={() => router.push('/saved-places')}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 3, alignSelf: 'flex-start' }}
          >
            <Text
              numberOfLines={1}
              style={{ fontSize: 14, fontWeight: '500', color: colors.brandDeep }}
            >
              {city ?? 'Set your home base'}
            </Text>
            <Icon name="chevron-down" size={14} color={colors.brandDeep} />
          </Pressable>
        )}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={unread ? 'Alerts, new' : 'Alerts'}
        onPress={() => router.push('/alerts')}
        style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
      >
        <Icon name="notifications-outline" size={25} />
        {unread && (
          <View
            style={{
              position: 'absolute',
              top: 9,
              right: 10,
              width: 11,
              height: 11,
              borderRadius: 6,
              borderWidth: 2,
              borderColor: colors.surface,
              backgroundColor: colors.heartOn,
            }}
          />
        )}
      </Pressable>
    </View>
  );
}
