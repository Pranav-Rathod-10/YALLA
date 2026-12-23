import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { FlatList, KeyboardAvoidingView, Platform, Text, View } from 'react-native';

import { MessageBox } from '../../components/MessageBox';
import { Button, Screen, styles } from '../../components/ui';
import { api, unwrap } from '../../lib/api';
import { showError } from '../../lib/toast';
import { useMe } from '../../lib/useMe';
import { colors } from '../../theme';

/** Group chat for the host and accepted travellers. Read-only 48 hours after the trip. */
export default function TripBoard() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const qc = useQueryClient();
  const { data: me } = useMe();
  const path = { trip_id: id };
  const queryKey = ['trip', id, 'board'];
  const trip = useQuery({
    queryKey: ['trip', id],
    queryFn: async () => unwrap(await api.GET('/v1/trips/{trip_id}', { params: { path } })),
  });
  const messages = useQuery({
    queryKey,
    queryFn: async () =>
      unwrap(await api.GET('/v1/trips/{trip_id}/messages', { params: { path } })),
    refetchInterval: 5000,
  });
  const send = useMutation({
    mutationFn: async (text: string) =>
      unwrap(await api.POST('/v1/trips/{trip_id}/messages', { params: { path }, body: { text } })),
    onSuccess: () => qc.invalidateQueries({ queryKey }),
    onError: showError,
  });
  const timeZone = trip.data?.timezone;
  // Inverted keeps the newest message in view, so the list goes newest first.
  const newestFirst = [...(messages.data ?? [])].reverse();

  return (
    <Screen>
      <KeyboardAvoidingView
        style={{ flex: 1, marginTop: 48, paddingBottom: 16 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
          <Button title="←" variant="secondary" onPress={() => router.back()} />
          <Text style={[styles.title, { flex: 1 }]} numberOfLines={1}>
            {trip.data?.title ?? 'Trip Board'}
          </Text>
        </View>
        {newestFirst.length === 0 && (
          <Text style={[styles.muted, { textAlign: 'center', marginTop: 24 }]}>
            {messages.isPending
              ? 'Loading…'
              : messages.isError
                ? 'Could not load messages.'
                : 'No messages yet. Say hi!'}
          </Text>
        )}
        <FlatList
          inverted
          data={newestFirst}
          keyExtractor={(m) => m.id}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item: m }) => {
            if (m.kind === 'system') {
              return (
                <Text style={[styles.muted, { textAlign: 'center', marginVertical: 8 }]}>
                  {m.text}
                </Text>
              );
            }
            const mine = m.sender?.id === me?.id;
            const time = new Date(m.created_at).toLocaleTimeString(undefined, {
              hour: 'numeric',
              minute: '2-digit',
              timeZone,
            });
            return (
              <View
                style={{
                  alignSelf: mine ? 'flex-end' : 'flex-start',
                  maxWidth: '80%',
                  backgroundColor: mine ? colors.brandTint : colors.surface,
                  borderRadius: 16,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  marginVertical: 4,
                }}
              >
                {!mine && (
                  <Text style={{ color: colors.brandDeep, fontSize: 13, fontWeight: '600' }}>
                    {m.sender?.name || 'Traveller'}
                  </Text>
                )}
                <Text style={{ color: colors.text, fontSize: 16 }}>{m.text}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 11, alignSelf: 'flex-end' }}>
                  {m.via_ai ? 'Sent with AI · ' : ''}
                  {time}
                </Text>
              </View>
            );
          }}
        />
        {trip.data &&
          (trip.data.board_open ? (
            <View style={{ paddingTop: 8 }}>
              <MessageBox
                placeholder="Message"
                sendLabel="Send"
                onSend={(text) => send.mutateAsync(text)}
              />
            </View>
          ) : (
            <Text style={[styles.muted, { textAlign: 'center', padding: 12 }]}>
              This trip is over, so the chat is closed. You can still read it.
            </Text>
          ))}
      </KeyboardAvoidingView>
    </Screen>
  );
}
