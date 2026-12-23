import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';

import { Button, Card, Chip, Screen, styles } from '../../components/ui';
import { api, unwrap } from '../../lib/api';
import { showError } from '../../lib/toast';
import { colors } from '../../theme';

export default function Requests() {
  const qc = useQueryClient();
  const [direction, setDirection] = useState<'sent' | 'received'>('sent');
  const { data = [] } = useQuery({
    queryKey: ['requests', direction],
    queryFn: async () =>
      unwrap(await api.GET('/v1/me/requests', { params: { query: { direction } } })),
  });
  const decide = useMutation({
    mutationFn: async (v: { id: string; status: 'accepted' | 'declined' }) =>
      unwrap(
        await api.PATCH('/v1/requests/{request_id}', {
          params: { path: { request_id: v.id } },
          body: { status: v.status },
        }),
      ),
    onSuccess: () => {
      for (const key of ['requests', 'trips', 'trip']) {
        void qc.invalidateQueries({ queryKey: [key] });
      }
    },
    onError: showError,
  });

  return (
    <Screen>
      <View style={[styles.row, { gap: 8, marginTop: 48, marginBottom: 12 }]}>
        <Button
          title="Sent"
          variant={direction === 'sent' ? 'primary' : 'secondary'}
          onPress={() => setDirection('sent')}
        />
        <Button
          title="Received"
          variant={direction === 'received' ? 'primary' : 'secondary'}
          onPress={() => setDirection('received')}
        />
      </View>
      <FlatList
        data={data}
        keyExtractor={(r) => r.id}
        ListEmptyComponent={<Text style={styles.muted}>Nothing here yet.</Text>}
        renderItem={({ item: r }) => (
          <Card>
            <Pressable
              accessibilityRole="button"
              accessibilityHint="Opens the trip"
              onPress={() => router.push(`/trip/${r.trip_id}`)}
              style={{ marginBottom: 8 }}
            >
              <Text style={styles.title}>
                {direction === 'sent'
                  ? r.trip_title
                  : `${r.requester.name || 'Someone'} wants to join ${r.trip_title}`}
              </Text>
              {r.message && <Text style={styles.muted}>“{r.message}”</Text>}
              <Text style={{ color: colors.brandDeep, fontSize: 13, marginTop: 4 }}>View trip</Text>
            </Pressable>
            <View style={[styles.row, { gap: 8 }]}>
              <Chip label={r.status} />
              {direction === 'received' && r.status === 'pending' && (
                <>
                  <Button
                    title="Decline"
                    variant="secondary"
                    disabled={decide.isPending}
                    onPress={() => decide.mutate({ id: r.id, status: 'declined' })}
                  />
                  <Button
                    title="Accept"
                    disabled={decide.isPending}
                    onPress={() => decide.mutate({ id: r.id, status: 'accepted' })}
                  />
                </>
              )}
            </View>
          </Card>
        )}
      />
    </Screen>
  );
}
