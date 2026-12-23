import type { Event, Place } from '@yalla/api-client';
import { concertGradient, formatDay, formatTime } from '@yalla/shared';
import { useQuery } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, Share, View } from 'react-native';

import { Art } from '../../components/Art';
import { Icon } from '../../components/Icon';
import { Sheet } from '../../components/Sheet';
import { Text } from '../../components/Text';
import { Button, Card, EmptyState, ListState, styles } from '../../components/ui';
import { api, unwrap, webUrl } from '../../lib/api';
import { useMe } from '../../lib/queries';
import { colors, radius, space, TAB_BAR_SPACE } from '../../theme';

/** Big concerts, each with rides there and back (spec 7.7). */
export default function Social() {
  const [chosen, setChosen] = useState<Event | null>(null);
  const events = useQuery({
    queryKey: ['events'],
    queryFn: async () => unwrap(await api.GET('/v1/events')),
  });
  return (
    <>
      <FlatList
        style={styles.page}
        contentContainerStyle={{ gap: 16, padding: space.screen, paddingBottom: TAB_BAR_SPACE }}
        data={events.data ?? []}
        keyExtractor={(e) => e.id}
        refreshing={events.isRefetching}
        onRefresh={() => void events.refetch()}
        ListHeaderComponent={
          <>
            <Text display accessibilityRole="header" style={styles.h1}>
              Big concerts
            </Text>
            <Text style={[styles.muted, { marginTop: 4 }]}>
              Tap a concert to find rides there or back home.
            </Text>
          </>
        }
        renderItem={({ item, index }) => (
          <ConcertCard event={item} index={index} onPress={() => setChosen(item)} />
        )}
        ListEmptyComponent={
          <ListState query={events} what="concerts">
            <EmptyState title="No concerts yet" text="Big events will show up here." />
          </ListState>
        }
      />
      <ConcertSheet event={chosen} onClose={() => setChosen(null)} />
    </>
  );
}

function ConcertCard({
  event,
  index,
  onPress,
}: {
  event: Event;
  index: number;
  onPress: () => void;
}) {
  const { venue, starts_at: at } = event;
  const day = formatDay(at, venue.timezone);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${event.name}, ${day}, ${venue.name}`}
      onPress={onPress}
    >
      <Card style={{ padding: 0 }}>
        <LinearGradient
          colors={concertGradient(index)}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            height: 132,
            overflow: 'hidden',
            borderTopLeftRadius: radius.card,
            borderTopRightRadius: radius.card,
          }}
        >
          <Art name="concert" width={203} height={142} style={{ right: 2, bottom: -16 }} />
          <View
            style={{
              position: 'absolute',
              top: 12,
              left: 12,
              paddingHorizontal: 12,
              paddingVertical: 5,
              borderRadius: radius.pill,
              backgroundColor: 'rgba(20,24,22,0.55)',
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '600', color: colors.brandInk }}>
              {day} · {formatTime(at, venue.timezone)} onwards
            </Text>
          </View>
        </LinearGradient>
        <View style={{ padding: 16, gap: 4 }}>
          <Text display style={{ fontSize: 18, fontWeight: '600', color: colors.ink }}>
            {event.name}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Icon name="location-outline" size={16} color={colors.muted} />
            <Text numberOfLines={1} style={[styles.muted, { flex: 1 }]}>
              {venue.address || venue.name}
            </Text>
          </View>
        </View>
      </Card>
    </Pressable>
  );
}

function ConcertSheet({ event, onClose }: { event: Event | null; onClose: () => void }) {
  const { data: me } = useMe();
  const home = me?.home_place;
  const find = (from: Place, to: Place) => {
    onClose();
    // `at` makes every choice new, so choosing the same concert twice works.
    router.navigate({
      pathname: '/trips',
      params: { from: JSON.stringify(from), to: JSON.stringify(to), at: String(Date.now()) },
    });
  };
  return (
    <Sheet open={event !== null} title={event?.name ?? 'Concert'} onClose={onClose}>
      {event && (
        <>
          <Text style={styles.muted}>
            {formatDay(event.starts_at, event.venue.timezone)} · {event.venue.address}. Find a ride:
          </Text>
          {home ? (
            <>
              <Choice
                title="Home → Concert"
                line={`${home.name} to ${event.venue.name}`}
                onPress={() => find(home, event.venue)}
              />
              <Choice
                title="Concert → Home"
                line={`${event.venue.name} to ${home.name}`}
                onPress={() => find(event.venue, home)}
              />
            </>
          ) : (
            <Button
              title="Set your home base to search rides"
              onPress={() => {
                onClose();
                router.push('/saved-places');
              }}
            />
          )}
          {webUrl !== '' && (
            <Button
              title="Share this event"
              variant="secondary"
              onPress={() =>
                void Share.share({
                  message: `Share a ride to ${event.name}: ${webUrl}/e/${event.id}`,
                })
              }
            />
          )}
        </>
      )}
    </Sheet>
  );
}

function Choice({ title, line, onPress }: { title: string; line: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${line}`}
      onPress={onPress}
      style={{
        minHeight: 72,
        justifyContent: 'center',
        paddingHorizontal: 16,
        borderRadius: radius.card,
        borderWidth: 1,
        borderColor: colors.line,
      }}
    >
      <Text style={{ fontSize: 16, fontWeight: '700', color: colors.ink }}>{title}</Text>
      <Text style={styles.muted}>{line}</Text>
    </Pressable>
  );
}
