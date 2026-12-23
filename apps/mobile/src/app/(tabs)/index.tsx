import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { Card, Screen, styles } from '../../components/ui';

const CARDS = [
  ['TRIPS', 'Find trips. Join the ride', '/trips'],
  ['POST A TRIP', 'Plan it. Post it.', '/post-trip'],
  ['REQUESTS', 'Track your requests', '/requests'],
  ['SOCIAL', 'Rides to big events.', '/social'],
] as const;

export default function Home() {
  return (
    <Screen>
      <Text style={[styles.h1, { marginTop: 48 }]}>Hey!</Text>
      <View style={{ gap: 12 }}>
        {CARDS.map(([title, line, href]) => (
          <Pressable key={title} onPress={() => router.push(href)}>
            <Card>
              <Text style={styles.title}>{title}</Text>
              <Text style={styles.muted}>{line}</Text>
            </Card>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
