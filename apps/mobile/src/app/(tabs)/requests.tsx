import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, View } from 'react-native';

import { RequestRow } from '../../components/RequestRow';
import { Segmented } from '../../components/Segmented';
import { EmptyState, ListState, styles } from '../../components/ui';
import { api, unwrap } from '../../lib/api';
import { space, TAB_BAR_SPACE } from '../../theme';

type Direction = 'sent' | 'received';

const TABS: { value: Direction; label: string }[] = [
  { value: 'sent', label: 'Sent' },
  { value: 'received', label: 'Received' },
];

/** Requests you sent, and requests on your trips (spec 7.6). */
export default function Requests() {
  const [direction, setDirection] = useState<Direction>('sent');
  const sent = direction === 'sent';
  const requests = useQuery({
    queryKey: ['requests', direction],
    queryFn: async () =>
      unwrap(await api.GET('/v1/me/requests', { params: { query: { direction } } })),
  });
  return (
    <FlatList
      style={styles.page}
      contentContainerStyle={{ gap: 12, padding: space.screen, paddingBottom: TAB_BAR_SPACE }}
      data={requests.data ?? []}
      keyExtractor={(r) => r.id}
      refreshing={requests.isRefetching}
      onRefresh={() => void requests.refetch()}
      ListHeaderComponent={
        <View style={{ marginBottom: 4 }}>
          <Segmented label="Requests" options={TABS} value={direction} onChange={setDirection} />
        </View>
      }
      renderItem={({ item }) => (
        <RequestRow
          request={item}
          direction={direction}
          onOpen={() => router.push(`/${sent ? 'trip' : 'manage'}/${item.trip_id}`)}
        />
      )}
      ListEmptyComponent={
        <ListState query={requests} what="requests">
          <EmptyState
            title={sent ? 'No requests sent' : 'No requests yet'}
            text={
              sent
                ? 'Find a trip and tap Request to Join.'
                : 'Requests on your trips will show up here.'
            }
          />
        </ListState>
      }
    />
  );
}
