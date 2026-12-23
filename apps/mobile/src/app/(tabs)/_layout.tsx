import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';

import type { ColorValue } from 'react-native';

import { colors } from '../../theme';

const icon = (name: ComponentProps<typeof Ionicons>['name']) =>
  function TabIcon({ color, size }: { color: ColorValue | null; size: number }) {
    return <Ionicons name={name} color={color as string} size={size} />;
  };

/** Four tabs from spec section 5, and Profile. The floating pill styling is left for the real UI pass. */
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brandDeep,
        tabBarActiveBackgroundColor: colors.brandTint,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: icon('home-outline') }} />
      <Tabs.Screen name="trips" options={{ title: 'Trips', tabBarIcon: icon('car-outline') }} />
      <Tabs.Screen
        name="requests"
        options={{ title: 'Requests', tabBarIcon: icon('file-tray-outline') }}
      />
      <Tabs.Screen
        name="social"
        options={{ title: 'Social', tabBarIcon: icon('musical-notes-outline') }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: 'Profile', tabBarIcon: icon('person-outline') }}
      />
    </Tabs>
  );
}
