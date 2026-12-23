import { Linking, Pressable, ScrollView, View } from 'react-native';

import { BackHeader } from '../components/Header';
import { Text } from '../components/Text';
import { Card, styles } from '../components/ui';
import { colors, space } from '../theme';

const CREDITS = [
  {
    href: 'https://www.openstreetmap.org/copyright',
    name: '© OpenStreetMap contributors',
    what: 'Places and roads, under the Open Database License',
  },
  { href: 'https://project-osrm.org', name: 'OSRM', what: 'Driving routes and times' },
  { href: 'https://photon.komoot.io', name: 'Photon by komoot', what: 'Place search' },
];

/** About Yalla. The map credits here are a licence condition: do not remove them. */
export default function About() {
  return (
    <View style={styles.page}>
      <BackHeader title="About" />
      <ScrollView contentContainerStyle={{ gap: 14, padding: space.screen }}>
        <Text style={styles.muted}>
          Yalla helps people going the same way share a ride and its cost. You pay each other
          directly; Yalla takes no money.
        </Text>
        <Card>
          <Text display style={styles.title}>
            Map credits
          </Text>
          {CREDITS.map((c) => (
            <Pressable
              key={c.href}
              accessibilityRole="link"
              onPress={() => void Linking.openURL(c.href)}
              style={{ paddingVertical: 8 }}
            >
              <Text style={{ fontSize: 15, fontWeight: '600', color: colors.ink }}>{c.name}</Text>
              <Text style={styles.muted}>{c.what}</Text>
            </Pressable>
          ))}
        </Card>
      </ScrollView>
    </View>
  );
}
