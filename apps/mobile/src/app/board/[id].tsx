import type { Schemas } from '@yalla/api-client';
import { dayLabel, formatTime, groupByDay } from '@yalla/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { FlatList, KeyboardAvoidingView, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '../../components/Avatar';
import { BackHeader } from '../../components/Header';
import { Icon } from '../../components/Icon';
import { MessageBox } from '../../components/MessageBox';
import { Text } from '../../components/Text';
import { EmptyState, ListState, styles } from '../../components/ui';
import { api, unwrap } from '../../lib/api';
import { useMe, useTrip } from '../../lib/queries';
import { showError } from '../../lib/toast';
import { colors, radius } from '../../theme';

type Message = Schemas['MessageOut'];

/** Group chat for the host and accepted travellers. Read-only 48 hours after the trip. */
export default function TripBoard() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { bottom } = useSafeAreaInsets();
  const client = useQueryClient();
  const { data: me } = useMe();
  const { data: trip } = useTrip(id);
  const path = { trip_id: id };
  const queryKey = ['trip', id, 'board'];
  const messages = useQuery({
    queryKey,
    queryFn: async () =>
      unwrap(await api.GET('/v1/trips/{trip_id}/messages', { params: { path } })),
    refetchInterval: 5000,
  });
  const send = useMutation({
    mutationFn: async (text: string) =>
      unwrap(await api.POST('/v1/trips/{trip_id}/messages', { params: { path }, body: { text } })),
    onSuccess: () => client.invalidateQueries({ queryKey }),
    onError: showError,
  });
  const zone = trip?.timezone ?? 'Asia/Kolkata';
  // The list is upside down to keep the newest message in view, so it goes newest first.
  const lines = groupByDay(messages.data ?? [], zone)
    .flatMap((day) => [{ id: day.date, day: day.date }, ...day.messages])
    .reverse();
  // The host always travels but is not counted in `seats_taken`.
  const members = trip ? trip.seats_taken + 1 : 0;
  const paddingBottom = Math.max(bottom, 12);

  return (
    <View style={styles.page}>
      <BackHeader
        title={trip?.title ?? 'Trip Board'}
        subtitle={trip && `${members} ${members === 1 ? 'Member' : 'Members'}`}
      />
      {trip && !trip.board_open && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            padding: 10,
            backgroundColor: colors.frozenBg,
          }}
        >
          <Icon name="snow-outline" size={16} color={colors.frozenInk} />
          <Text style={{ fontSize: 14, fontWeight: '600', color: colors.frozenInk }}>
            Channel is frozen
          </Text>
        </View>
      )}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        // The keyboard covers the space kept for the home indicator, so take it off again.
        keyboardVerticalOffset={8 - paddingBottom}
      >
        {lines.length === 0 ? (
          <View style={{ flex: 1 }}>
            <ListState query={messages} what="messages">
              <EmptyState title="No messages yet" text="Say hi to the others on this trip." />
            </ListState>
          </View>
        ) : (
          <FlatList
            inverted
            style={{ flex: 1 }}
            contentContainerStyle={{ gap: 10, paddingHorizontal: 14, paddingVertical: 14 }}
            data={lines}
            keyExtractor={(m) => m.id}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) =>
              'day' in item ? (
                <DayPill label={dayLabel(item.day, zone)} />
              ) : (
                <Bubble message={item} mine={item.sender?.id === me?.id} zone={zone} />
              )
            }
          />
        )}
        {trip && (
          <View style={{ paddingHorizontal: 14, paddingTop: 8, paddingBottom }}>
            {trip.board_open ? (
              <MessageBox
                round
                placeholder="Write a message"
                sendLabel="Send message"
                onSend={(text) => send.mutateAsync(text)}
              />
            ) : (
              <Text
                style={{
                  paddingHorizontal: 18,
                  paddingVertical: 14,
                  borderRadius: radius.pill,
                  overflow: 'hidden',
                  color: colors.subtle,
                  backgroundColor: colors.surface,
                }}
              >
                This trip is over. You can still read the chat.
              </Text>
            )}
          </View>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

const DayPill = ({ label }: { label: string }) => (
  <View
    style={{
      alignSelf: 'center',
      paddingHorizontal: 14,
      paddingVertical: 4,
      borderRadius: radius.pill,
      backgroundColor: colors.muted,
    }}
  >
    <Text style={{ fontSize: 12, fontWeight: '600', color: colors.brandInk }}>{label}</Text>
  </View>
);

/** System line, white bubble with the sender's photo circle, or your own green bubble. */
function Bubble({ message: m, mine, zone }: { message: Message; mine: boolean; zone: string }) {
  if (m.kind === 'system') {
    return <Text style={[styles.muted, { textAlign: 'center' }]}>{m.text}</Text>;
  }
  const sender = m.sender?.name || 'Traveller';
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 8,
        justifyContent: mine ? 'flex-end' : 'flex-start',
      }}
    >
      {!mine && <Avatar name={sender} size={32} />}
      <View
        style={{
          maxWidth: '78%',
          paddingHorizontal: 14,
          paddingVertical: 9,
          borderRadius: 18,
          borderBottomRightRadius: mine ? 6 : 18,
          borderBottomLeftRadius: mine ? 18 : 6,
          backgroundColor: mine ? colors.brand : colors.surface,
        }}
      >
        {!mine && (
          <Text style={{ fontSize: 12, fontWeight: '600', color: colors.brandDeep }}>{sender}</Text>
        )}
        <Text style={{ fontSize: 16, color: mine ? colors.brandInk : colors.ink }}>{m.text}</Text>
        <Text
          style={{
            marginTop: 2,
            fontSize: 11,
            textAlign: 'right',
            color: mine ? colors.brandInk : colors.muted,
          }}
        >
          {m.via_ai ? 'Sent with AI · ' : ''}
          {formatTime(m.created_at, zone)}
        </Text>
      </View>
    </View>
  );
}
