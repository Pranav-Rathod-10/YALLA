import { formFromTrip, toTripPatch } from '@yalla/shared';
import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, Pressable, View } from 'react-native';

import { BackHeader } from '../../components/Header';
import { Text } from '../../components/Text';
import { TripForm } from '../../components/TripForm';
import { EmptyState, ListState, styles } from '../../components/ui';
import { api, ensureOk } from '../../lib/api';
import { useTrip, useUpdateTrip } from '../../lib/queries';
import { showError } from '../../lib/toast';
import { colors, radius } from '../../theme';

/** Change or delete a trip you host (spec 7.13). */
export default function EditTrip() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const client = useQueryClient();
  const query = useTrip(id);
  const trip = query.data;
  const update = useUpdateTrip(id, () => router.back());
  if (!trip?.is_host || trip.status === 'completed') {
    return (
      <View style={styles.page}>
        <BackHeader title="Edit Trip" />
        <ListState query={query} what="this trip">
          <EmptyState
            title="You cannot edit this trip"
            text="Only the host can edit a trip that has not finished."
          />
        </ListState>
      </View>
    );
  }
  const remove = async () => {
    try {
      ensureOk(await api.DELETE('/v1/trips/{trip_id}', { params: { path: { trip_id: id } } }));
      // Leave the trip's screens first, so they never ask for a trip that is gone.
      router.dismissAll();
      router.navigate('/trips');
      void client.invalidateQueries({ queryKey: ['trips'] });
      void client.invalidateQueries({ queryKey: ['requests'] });
    } catch (e) {
      showError(e);
    }
  };
  const confirm = () =>
    Alert.alert(
      'Delete this trip?',
      'Everyone on the trip will be told it was cancelled, and the Trip Board will close. This cannot be undone.',
      [
        { text: 'Keep trip', style: 'cancel' },
        { text: 'Delete Trip', style: 'destructive', onPress: () => void remove() },
      ],
    );
  return (
    <TripForm
      editing
      title="Edit Trip"
      initial={formFromTrip(trip)}
      submitLabel="Update Trip"
      busy={update.isPending}
      onSubmit={(form) => update.mutate(toTripPatch(form)!)}
      right={
        <Pressable
          accessibilityRole="button"
          hitSlop={6}
          onPress={confirm}
          style={{
            paddingHorizontal: 14,
            paddingVertical: 9,
            borderRadius: radius.pill,
            borderWidth: 1,
            borderColor: colors.dangerLine,
            backgroundColor: colors.surface,
          }}
        >
          <Text style={{ fontSize: 14, fontWeight: '600', color: colors.danger }}>Delete Trip</Text>
        </Pressable>
      }
    />
  );
}
