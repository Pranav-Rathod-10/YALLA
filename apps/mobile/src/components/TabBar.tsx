import type { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radius } from '../theme';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const TABS: Record<string, { label: string; icon: IconName }> = {
  index: { label: 'Home', icon: 'home-outline' },
  trips: { label: 'Trips', icon: 'car-outline' },
  requests: { label: 'Requests', icon: 'file-tray-outline' },
  social: { label: 'Social', icon: 'musical-notes-outline' },
};

/** Floating pill with four tabs, the same as on the web (spec section 4). */
export function TabBar({ state, emitter, navigateToTab }: TabBarProps) {
  const { bottom } = useSafeAreaInsets();
  return (
    <View
      accessibilityRole="tablist"
      style={{
        position: 'absolute',
        left: 14,
        right: 14,
        bottom: Math.max(bottom, 22),
        height: 68,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        borderRadius: radius.pill,
        backgroundColor: 'rgba(255,255,255,0.94)',
        shadowColor: '#000',
        shadowOpacity: 0.12,
        shadowRadius: 24,
        shadowOffset: { width: 0, height: 8 },
        elevation: 8,
      }}
    >
      {state.routes.map((route, index) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const active = state.index === index;
        const color = active ? colors.brandDeep : colors.muted;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected: active }}
            onPress={() => {
              const event = emitter.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!active && !event.defaultPrevented) navigateToTab(route.key);
            }}
            style={{
              flex: 1,
              height: 52,
              gap: 2,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: radius.pill,
              backgroundColor: active ? colors.brandTint : undefined,
            }}
          >
            <Icon name={tab.icon} size={23} color={color} />
            <Text maxFontSizeMultiplier={1.2} style={{ fontSize: 12, fontWeight: '600', color }}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
