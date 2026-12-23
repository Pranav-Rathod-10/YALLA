import type { Schemas } from '@yalla/api-client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { View } from 'react-native';

import { api, unwrap } from '../lib/api';
import { showError } from '../lib/toast';
import { colors } from '../theme';
import { MessageBox } from './MessageBox';
import { Text } from './Text';
import { Card, styles } from './ui';

/** Questions to the host with one reply each (proposal 0003). Managers see all and can reply. */
export function QueriesCard({ trip, manages }: { trip: Schemas['TripDetail']; manages: boolean }) {
  const qc = useQueryClient();
  const queryKey = ['trip', trip.id, 'queries'];
  const path = { trip_id: trip.id };
  const { data = [] } = useQuery({
    queryKey,
    queryFn: async () => unwrap(await api.GET('/v1/trips/{trip_id}/queries', { params: { path } })),
  });
  const done = {
    onSuccess: () => qc.invalidateQueries({ queryKey }),
    onError: showError,
  };
  const ask = useMutation({
    mutationFn: async (text: string) =>
      unwrap(await api.POST('/v1/trips/{trip_id}/queries', { params: { path }, body: { text } })),
    ...done,
  });
  const reply = useMutation({
    mutationFn: async (v: { id: string; text: string }) =>
      unwrap(
        await api.POST('/v1/trips/{trip_id}/queries/{query_id}/reply', {
          params: { path: { ...path, query_id: v.id } },
          body: { text: v.text },
        }),
      ),
    ...done,
  });

  return (
    <Card>
      <Text display style={styles.title}>
        {manages ? `Queries (${data.length})` : 'Ask the host'}
      </Text>
      {manages && data.length === 0 && (
        <Text style={styles.muted}>Questions from travellers will be shown here.</Text>
      )}
      {data.map((q) => (
        <View key={q.id} style={{ paddingVertical: 10, gap: 4 }}>
          {manages && <Text style={{ fontWeight: '600' }}>{q.asker.name || 'Someone'}</Text>}
          <Text style={{ color: colors.ink, fontSize: 15 }}>{q.text}</Text>
          {q.via_ai && <Text style={[styles.muted, { fontSize: 11 }]}>Sent with AI</Text>}
          {q.reply ? (
            <Text style={{ color: colors.brandDeep, fontSize: 15 }}>
              Reply: {q.reply}
              {q.reply_via_ai ? ' (sent with AI)' : ''}
            </Text>
          ) : manages ? (
            <MessageBox
              placeholder="Write your reply"
              sendLabel="Reply"
              onSend={(text) => reply.mutateAsync({ id: q.id, text })}
            />
          ) : (
            <Text style={styles.muted}>Waiting for a reply</Text>
          )}
        </View>
      ))}
      {!manages && (
        <View style={{ marginTop: 8 }}>
          <MessageBox
            placeholder="Is there space for a suitcase?"
            sendLabel="Ask"
            onSend={(text) => ask.mutateAsync(text)}
          />
        </View>
      )}
    </Card>
  );
}
