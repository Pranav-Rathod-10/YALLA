import { formatDay } from '@yalla/shared';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '../../components/Avatar';
import { BackButton, BackHeader } from '../../components/Header';
import { RequestRow } from '../../components/RequestRow';
import { Segmented } from '../../components/Segmented';
import { Text } from '../../components/Text';
import { Card, EmptyState, ListState, styles, SwitchRow } from '../../components/ui';
import { api, unwrap } from '../../lib/api';
import { useTrip, useUpdateTrip } from '../../lib/queries';
import { colors, space } from '../../theme';

type Tab = 'requests' | 'travelling' | 'dropped';

/** The host's page for one trip: requests, who is travelling, and Trip full (spec 7.11). */
export default function Manage() {
  const { id, tab: first } = useLocalSearchParams<{ id: string; tab?: Tab }>();
  const { top } = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>(first ?? 'requests');
  const tripQuery = useTrip(id);
  const trip = tripQuery.data;
  const host = trip?.is_host === true;
  const params = { path: { trip_id: id } };
  const requests = useQuery({
    queryKey: ['manage', id, 'requests'],
    enabled: host,
    queryFn: async () =>
      unwrap(
        await api.GET('/v1/trips/{trip_id}/requests', {
          params: { ...params, query: { status: 'pending' } },
        }),
      ),
  });
  const people = useQuery({
    queryKey: ['manage', id, 'people'],
    enabled: host,
    queryFn: async () => unwrap(await api.GET('/v1/trips/{trip_id}/travellers', { params })),
  });
  const update = useUpdateTrip(id);

  if (!trip || !host) {
    return (
      <View style={styles.page}>
        <BackHeader title="Manage" />
        <ListState query={tripQuery} what="this trip">
          <EmptyState
            title="Only the host can manage this trip"
            text="Open the trip to see its details."
          />
        </ListState>
      </View>
    );
  }
  const dropped = people.data?.filter((p) => p.status === 'dropped_out') ?? [];
  const travelling = people.data?.filter((p) => p.status !== 'dropped_out') ?? [];
  const seatsGone = trip.seats_left <= 0;
  const full = update.isPending ? update.variables.full === true : trip.status === 'full';
  const list = tab === 'dropped' ? dropped : travelling;
  return (
    <View style={styles.page}>
      <StatusBar style="light" />
      <View
        style={{
          gap: 4,
          paddingTop: top + 6,
          paddingBottom: 18,
          paddingHorizontal: space.screen,
          backgroundColor: colors.headerDark,
        }}
      >
        <BackButton dark />
        <Text
          display
          accessibilityRole="header"
          style={[styles.h1, { marginTop: 10, color: colors.brandInk }]}
        >
          Manage
        </Text>
        <Text style={{ fontSize: 14, color: '#d5d9d6' }}>
          {trip.title} / {formatDay(trip.departs_at, trip.timezone)}
        </Text>
        {trip.status !== 'completed' && (
          <View style={{ marginTop: 10 }}>
            <SwitchRow
              light
              label="Trip full"
              text={seatsGone ? 'All seats are taken.' : undefined}
              value={full || seatsGone}
              // Every seat taken already closes the trip, so there is nothing to change.
              disabled={seatsGone || update.isPending}
              onChange={(on) => update.mutate({ full: on })}
            />
          </View>
        )}
      </View>
      <ScrollView contentContainerStyle={{ gap: 12, padding: space.screen, paddingBottom: 40 }}>
        <Segmented<Tab>
          label="Manage trip"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'requests', label: `Requests (${requests.data?.length ?? 0})` },
            { value: 'travelling', label: `Going (${travelling.length})` },
            { value: 'dropped', label: `Left (${dropped.length})` },
          ]}
        />
        {tab === 'requests' ? (
          requests.data?.length ? (
            requests.data.map((r) => <RequestRow key={r.id} request={r} direction="received" />)
          ) : (
            <ListState query={requests} what="requests">
              <EmptyState title="No new requests" text="New requests will show up here." />
            </ListState>
          )
        ) : list.length ? (
          list.map(({ user }) => (
            <Card
              key={user.id}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}
            >
              <Avatar name={user.name} />
              <Text style={{ fontSize: 16, fontWeight: '700', color: colors.ink }}>
                {user.name || 'Traveller'}
              </Text>
            </Card>
          ))
        ) : (
          <ListState query={people} what="travellers">
            <EmptyState
              title={tab === 'dropped' ? 'No one dropped out' : 'Nobody travelling yet'}
              text={tab === 'dropped' ? undefined : 'Accepted people appear here.'}
            />
          </ListState>
        )}
      </ScrollView>
    </View>
  );
}
