import type { Trip } from '@yalla/api-client';
import { formatCost, formatWindow, seatsBadge, vehicleText } from '@yalla/shared';
import { Pressable, View } from 'react-native';

import { useSaveTrip } from '../lib/queries';
import { colors } from '../theme';
import { AvatarStack } from './Avatar';
import { Icon } from './Icon';
import { Text } from './Text';
import { Card, Pill, styles } from './ui';

const row = { flexDirection: 'row', alignItems: 'center', gap: 8 } as const;

/** Trip in the list (spec 7.3): when, who is going, where, and the price. */
export function TripCard({ trip, onPress }: { trip: Trip; onPress: () => void }) {
  const save = useSaveTrip();
  // Show the new heart at once, before the server answers.
  const saved = save.isPending ? save.variables.saved : trip.saved;
  const full = trip.status === 'full' || trip.seats_left === 0;
  const badge = full ? 'Trip full' : seatsBadge(trip.seats_left);
  const place = [styles.muted, { flexShrink: 1 }];
  return (
    <View>
      <Pressable accessibilityRole="button" onPress={onPress}>
        <Card style={{ gap: 12 }}>
          <View style={row}>
            <Pill
              tone="time"
              label={formatWindow(trip.departs_at, trip.window_ends_at, trip.timezone)}
            />
          </View>
          <View style={row}>
            <AvatarStack people={trip.travellers} />
            <Text style={styles.muted}>
              • {trip.seats_taken + 1}/{trip.passenger_seats + 1} going
            </Text>
            {badge && <Pill tone="warn" label={badge} />}
          </View>
          <Text display style={styles.title}>
            {trip.title}
          </Text>
          <View style={[row, { gap: 6 }]}>
            <Icon name="location-outline" size={17} color={colors.brand} />
            <Text numberOfLines={1} style={place}>
              {trip.from_place.name}
            </Text>
            <Icon name="arrow-forward" size={14} color={colors.muted} />
            <Text numberOfLines={1} style={place}>
              {trip.to_place.name}
            </Text>
          </View>
          <View style={[row, { flexWrap: 'wrap' }]}>
            <Pill label={vehicleText(trip)} />
            <Pill label={formatCost(trip.cost_per_person, trip.cost_shared)} />
            {trip.females_only && <Pill tone="female" label="Females only" />}
            {trip.is_host && <Pill tone="host" label="You are hosting" />}
          </View>
        </Card>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={saved ? 'Unsave trip' : 'Save trip'}
        accessibilityState={{ selected: saved }}
        disabled={save.isPending}
        onPress={() => save.mutate({ id: trip.id, saved: !saved })}
        style={{
          position: 'absolute',
          top: 6,
          right: 6,
          width: 44,
          height: 44,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon
          name={saved ? 'heart' : 'heart-outline'}
          size={24}
          color={saved ? colors.heartOn : colors.muted}
        />
      </Pressable>
    </View>
  );
}
