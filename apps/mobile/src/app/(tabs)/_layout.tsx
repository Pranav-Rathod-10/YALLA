import { Tabs } from 'expo-router';

import { AppHeader } from '../../components/Header';
import { TabBar } from '../../components/TabBar';

/** Four tabs under one header (spec section 5). Profile opens from the avatar. */
export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ header: () => <AppHeader /> }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="trips" options={{ title: 'Trips' }} />
      <Tabs.Screen name="requests" options={{ title: 'Requests' }} />
      <Tabs.Screen name="social" options={{ title: 'Social' }} />
    </Tabs>
  );
}
