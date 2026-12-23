import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Share, Text, TextInput } from 'react-native';

import { QueriesCard } from '../../components/QueriesCard';
import { RideCard } from '../../components/RideCard';
import { TripCard } from '../../components/TripCard';
import { Button, Card, Screen, styles } from '../../components/ui';
import { api, unwrap, webUrl } from '../../lib/api';
import { showError } from '../../lib/toast';
import { useMe } from '../../lib/useMe';
import { colors } from '../../theme';

export default function TripDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const qc = useQueryClient();
  const { data: me } = useMe();
  const [message, setMessage] = useState('');
  const { data: trip, isError } = useQuery({
    queryKey: ['trip', id],
    queryFn: async () =>
      unwrap(await api.GET('/v1/trips/{trip_id}', { params: { path: { trip_id: id } } })),
  });
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['trip', id] });
    void qc.invalidateQueries({ queryKey: ['trips'] });
    void qc.invalidateQueries({ queryKey: ['requests'] });
  };
  const request = useMutation({
    mutationFn: async () =>
      unwrap(
        await api.POST('/v1/trips/{trip_id}/requests', {
          params: { path: { trip_id: id } },
          body: { message: message.trim() || null },
        }),
      ),
    onSuccess: refresh,
    onError: showError,
  });
  const cancel = useMutation({
    mutationFn: async (requestId: string) =>
      unwrap(
        await api.DELETE('/v1/requests/{request_id}', {
          params: { path: { request_id: requestId } },
        }),
      ),
    onSuccess: refresh,
    onError: showError,
  });

  const back = <Button title="← Back" variant="secondary" onPress={() => router.back()} />;
  if (!trip) {
    return (
      <Screen>
        <ScrollView style={{ marginTop: 48 }}>
          {back}
          <Text style={[styles.muted, { marginTop: 16 }]}>
            {isError ? 'Could not open this trip. It may have been deleted.' : 'Loading…'}
          </Text>
        </ScrollView>
      </Screen>
    );
  }

  const onBoard = trip.is_host || trip.is_traveller;
  const manages = trip.is_host || (trip.cohost_id != null && trip.cohost_id === me?.id);
  const pending = trip.my_request?.status === 'pending' ? trip.my_request : null;

  return (
    <Screen>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={{ marginTop: 48 }}
          contentContainerStyle={{ gap: 12, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
        >
          {back}
          <TripCard trip={trip} />
          <RideCard trip={trip} manages={manages} />
          {onBoard && (
            <Button title="Trip Board" onPress={() => router.push(`/board/${trip.id}`)} />
          )}
          {webUrl !== '' && (
            <Button
              title="Share this trip"
              variant="secondary"
              onPress={() =>
                void Share.share({ message: `Join my ride on Yalla: ${webUrl}/t/${trip.id}` })
              }
            />
          )}
          <Card>
            <Text style={styles.title}>Travellers ({trip.travellers.length})</Text>
            {trip.travellers.map((t) => (
              <Text key={t.id} style={{ color: colors.text, paddingVertical: 4 }}>
                {t.name || 'Traveller'}
                {t.id === trip.host.id ? ' · Host' : ''}
              </Text>
            ))}
          </Card>
          {!onBoard && (
            <Card>
              {pending ? (
                <>
                  <Text style={[styles.title, { marginBottom: 12 }]}>
                    Request sent. The host will decide.
                  </Text>
                  <Button
                    title="Cancel request"
                    variant="secondary"
                    disabled={cancel.isPending}
                    onPress={() => cancel.mutate(pending.id)}
                  />
                </>
              ) : (
                <>
                  <TextInput
                    style={[styles.input, { minHeight: 80 }]}
                    multiline
                    maxLength={1024}
                    placeholder="Send the host a message with any requests you may have (optional)."
                    placeholderTextColor={colors.textSubtle}
                    accessibilityLabel="Message to the host"
                    value={message}
                    onChangeText={setMessage}
                  />
                  <Button
                    title={
                      trip.seats_left === 0 || trip.full
                        ? 'Trip full'
                        : trip.joining === 'instant'
                          ? 'Join now'
                          : 'Request to Join'
                    }
                    disabled={!trip.can_request || request.isPending}
                    onPress={() => request.mutate()}
                  />
                </>
              )}
            </Card>
          )}
          {(manages || !onBoard) && <QueriesCard trip={trip} manages={manages} />}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
