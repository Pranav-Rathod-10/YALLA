import { router } from 'expo-router';
import { Linking, Pressable, ScrollView, Text } from 'react-native';

import { Button, Card, Screen, styles } from '../components/ui';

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
    <Screen>
      <ScrollView style={{ marginTop: 48 }}>
        <Button title="← Back" variant="secondary" onPress={() => router.back()} />
        <Text style={[styles.h1, { marginTop: 16 }]}>About</Text>
        <Text style={[styles.muted, { marginBottom: 16 }]}>
          Yalla helps people going the same way share a ride and its cost. You pay each other
          directly; Yalla takes no money.
        </Text>
        <Card>
          <Text style={styles.title}>Map credits</Text>
          {CREDITS.map((c) => (
            <Pressable
              key={c.href}
              accessibilityRole="link"
              onPress={() => void Linking.openURL(c.href)}
              style={{ paddingVertical: 8 }}
            >
              <Text style={{ fontSize: 15, fontWeight: '600' }}>{c.name}</Text>
              <Text style={styles.muted}>{c.what}</Text>
            </Pressable>
          ))}
        </Card>
      </ScrollView>
    </Screen>
  );
}
