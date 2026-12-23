import type { Place, Schemas } from '@yalla/api-client';
import { windowText } from '@yalla/shared';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChoiceRow } from '../../components/ChoiceRow';
import { DateStrip } from '../../components/DateStrip';
import { DepartureSheet } from '../../components/DepartureSheet';
import { Icon } from '../../components/Icon';
import { PlacePicker, type Point } from '../../components/PlacePicker';
import { Segmented } from '../../components/Segmented';
import { Text } from '../../components/Text';
import { TripCard } from '../../components/TripCard';
import { Button, EmptyState, ListState, styles } from '../../components/ui';
import { api, unwrap } from '../../lib/api';
import { colors, radius, space } from '../../theme';

// Auto: the API picks a few km in a city and more between cities.
const RADII = [
  { value: 0, label: 'Auto' },
  ...[1, 3, 5, 10, 25].map((km) => ({ value: km, label: `${km} km` })),
];

type Kind = 'all' | Schemas['RideType'];
const KINDS: { value: Kind; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'cab', label: 'Cabs' },
  { value: 'own_car', label: 'Cars' },
];

type Filters = {
  kind: Kind;
  date?: string;
  startMin?: number;
  from: Point | null;
  to: Point | null;
  fromKm: number;
  toKm: number;
};
const NONE: Filters = { kind: 'all', from: null, to: null, fromKm: 0, toKm: 0 };

const point = (json: string | undefined): Point | null => {
  if (!json) return null;
  const place = JSON.parse(json) as Place;
  return { name: place.name, place };
};

/** Every open trip, with filters for the day, cab or car, places and time (spec 7.3). */
export default function Trips() {
  const { bottom } = useSafeAreaInsets();
  const [filters, setFilters] = useState(NONE);
  const [picking, setPicking] = useState<'from' | 'to' | 'time' | null>(null);
  const change = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }));

  // A concert on Social opens this tab with both ends filled in.
  const params = useLocalSearchParams<{ from?: string; to?: string; at?: string }>();
  const [seen, setSeen] = useState<string>();
  if (params.at !== seen) {
    setSeen(params.at);
    setFilters({ ...NONE, from: point(params.from), to: point(params.to) });
  }

  const { kind, date, startMin, from, to, fromKm, toKm } = filters;
  const query = {
    ride_type: kind === 'all' ? undefined : kind,
    date,
    time_min: startMin,
    from_place_id: from?.place?.id,
    from_near: from?.near,
    from_radius_km: (from && fromKm) || undefined,
    to_place_id: to?.place?.id,
    to_near: to?.near,
    to_radius_km: (to && toKm) || undefined,
  };
  const filtered = Object.values(query).some((v) => v !== undefined);
  const trips = useQuery({
    queryKey: ['trips', query],
    queryFn: async () => unwrap(await api.GET('/v1/trips', { params: { query } })),
  });

  return (
    <View style={styles.page}>
      <FlatList
        contentContainerStyle={{ gap: 12, padding: space.screen, paddingBottom: 200 }}
        data={trips.data ?? []}
        keyExtractor={(t) => t.id}
        refreshing={trips.isRefetching}
        onRefresh={() => void trips.refetch()}
        ListHeaderComponent={
          <View style={{ gap: 14 }}>
            <DateStrip value={date} onChange={(d) => change({ date: d })} />
            <Segmented
              label="Ride type"
              options={KINDS}
              value={kind}
              onChange={(k) => change({ kind: k })}
            />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon name="options-outline" size={16} color={colors.muted} />
              <Text style={{ fontSize: 12, fontWeight: '600', color: colors.muted }}>
                Filter by
              </Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginHorizontal: -space.screen, marginTop: -4 }}
              contentContainerStyle={{ gap: 8, paddingHorizontal: space.screen }}
            >
              <FilterChip
                label="Destination"
                value={to?.name}
                onPress={() => setPicking('to')}
                onClear={() => change({ to: null, toKm: 0 })}
              />
              <FilterChip
                label="Start point"
                value={from?.name}
                onPress={() => setPicking('from')}
                onClear={() => change({ from: null, fromKm: 0 })}
              />
              <FilterChip
                label="Departure time"
                value={startMin === undefined ? undefined : windowText(startMin, 30)}
                onPress={() => setPicking('time')}
                onClear={() => change({ startMin: undefined })}
              />
            </ScrollView>
            {from && (
              <ChoiceRow
                label="Start within"
                options={RADII}
                value={fromKm}
                onChange={(km) => change({ fromKm: km })}
              />
            )}
            {to && (
              <ChoiceRow
                label="End within"
                options={RADII}
                value={toKm}
                onChange={(km) => change({ toKm: km })}
              />
            )}
            <Text display accessibilityRole="header" style={{ fontSize: 15, color: colors.ink }}>
              Explore all trips
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <TripCard trip={item} onPress={() => router.push(`/trip/${item.id}`)} />
        )}
        ListEmptyComponent={
          <ListState query={trips} what="trips">
            <EmptyState
              title={filtered ? 'No trips match these filters.' : 'No trips yet'}
              text={filtered ? 'Clear a filter to see more.' : 'Be the first to post one.'}
              action={
                filtered && (
                  <Button
                    title="Clear filters"
                    variant="secondary"
                    onPress={() => setFilters(NONE)}
                  />
                )
              }
            />
          </ListState>
        }
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Post a trip"
        onPress={() => router.push('/post-trip')}
        style={{
          position: 'absolute',
          right: space.screen,
          bottom: Math.max(bottom, 22) + 82,
          height: 48,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingHorizontal: 18,
          borderRadius: radius.pill,
          backgroundColor: colors.brand,
          shadowColor: '#000',
          shadowOpacity: 0.2,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 6 },
          elevation: 6,
        }}
      >
        <Icon name="add" color={colors.brandInk} />
        <Text style={{ fontSize: 14, fontWeight: '700', color: colors.brandInk }}>POST A TRIP</Text>
      </Pressable>
      <PlacePicker
        title={picking === 'to' ? 'Destination' : 'Start point'}
        open={picking === 'from' || picking === 'to'}
        allowCurrent
        onClose={() => setPicking(null)}
        onPick={(picked) => change(picking === 'to' ? { to: picked } : { from: picked })}
      />
      <DepartureSheet
        mode="filter"
        open={picking === 'time'}
        value={startMin === undefined ? null : { startMin, windowMin: 30 }}
        onClose={() => setPicking(null)}
        onDone={(d) => change({ startMin: d.startMin })}
      />
    </View>
  );
}

function FilterChip({
  label,
  value,
  onPress,
  onClear,
}: {
  label: string;
  value?: string;
  onPress: () => void;
  onClear: () => void;
}) {
  const on = value !== undefined;
  return (
    <View
      style={{
        flexDirection: 'row',
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: on ? colors.brand : colors.line,
        backgroundColor: on ? colors.brandTint : colors.surface,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={on ? `${label}: ${value}` : label}
        onPress={onPress}
        style={{
          minHeight: 42,
          justifyContent: 'center',
          paddingLeft: 16,
          paddingRight: on ? 6 : 16,
        }}
      >
        <Text
          numberOfLines={1}
          style={{
            maxWidth: 190,
            fontSize: 14,
            fontWeight: '600',
            color: on ? colors.brandDeep : colors.ink,
          }}
        >
          {value ?? label}
        </Text>
      </Pressable>
      {on && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Clear ${label}`}
          onPress={onClear}
          style={{ width: 38, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name="close" size={18} color={colors.brandDeep} />
        </Pressable>
      )}
    </View>
  );
}
