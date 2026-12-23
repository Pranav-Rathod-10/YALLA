import type { Schemas } from '@yalla/api-client';
import { formatCost, formatDay, formatWindow, vehicleText } from '@yalla/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Share, TextInput, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '../../components/Avatar';
import { BackButton, BackHeader, IconButton } from '../../components/Header';
import { Icon, type IconName } from '../../components/Icon';
import { QueriesCard } from '../../components/QueriesCard';
import { RideCard } from '../../components/RideCard';
import { Sheet } from '../../components/Sheet';
import { Text } from '../../components/Text';
import {
  BottomBar,
  Button,
  Card,
  EmptyState,
  ListState,
  Pill,
  Row,
  styles,
} from '../../components/ui';
import { api, ensureOk, unwrap, webUrl } from '../../lib/api';
import { useMe, useSaveTrip, useTrip, useTripAction } from '../../lib/queries';
import { colors, space } from '../../theme';

type Trip = Schemas['TripDetail'];
type Panel = 'menu' | 'request' | 'cohost' | null;

const isFull = (trip: Trip) => trip.status === 'full' || trip.seats_left === 0;

/** One trip, for visitors, travellers and the host (spec 7.4, 7.10). */
export default function TripDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: me } = useMe();
  const [panel, setPanel] = useState<Panel>(null);
  const query = useTrip(id);
  const trip = query.data;
  if (!trip) {
    return (
      <View style={styles.page}>
        <BackHeader title="Trip" />
        <ListState query={query} what="this trip">
          <EmptyState title="Trip not found" />
        </ListState>
      </View>
    );
  }
  const onBoard = trip.is_host || trip.is_traveller;
  const manages = trip.is_host || (trip.cohost_id != null && trip.cohost_id === me?.id);
  const close = () => setPanel(null);
  const status = !onBoard
    ? null
    : trip.status === 'completed'
      ? 'Trip completed'
      : !trip.is_host
        ? 'You are on this trip'
        : isFull(trip)
          ? 'Trip full'
          : 'You are hosting this trip';
  return (
    <View style={styles.page}>
      <StatusBar style="light" />
      <ScrollView
        style={{ flex: 1 }}
        // Scrolls the box you are typing in above the keyboard.
        automaticallyAdjustKeyboardInsets
        bounces={false}
        contentContainerStyle={{ paddingBottom: 28 }}
        keyboardShouldPersistTaps="handled"
      >
        <DarkHeader trip={trip} onMenu={onBoard ? () => setPanel('menu') : undefined} />
        <View style={{ gap: 14, marginTop: -40, paddingHorizontal: space.screen }}>
          <Card>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Icon name="location-outline" size={24} color={colors.brand} />
              <View style={{ flex: 1 }}>
                <Text display style={styles.title}>
                  {trip.from_place.name} to {trip.to_place.name}
                </Text>
                <Text style={styles.muted}>Pickup: {trip.pickup}</Text>
              </View>
            </View>
            {status && (
              <Text style={{ marginTop: 8, fontWeight: '600', color: colors.brandDeep }}>
                {status}
              </Text>
            )}
          </Card>
          {trip.is_host && <HostShortcuts trip={trip} />}
          <RideCard trip={trip} manages={manages} />
          <DetailsCard trip={trip} />
          <PeopleCard trip={trip} onCohost={() => setPanel('cohost')} />
          {(manages || !onBoard) && <QueriesCard trip={trip} manages={manages} />}
        </View>
      </ScrollView>
      <BottomBar>
        {onBoard ? (
          <Button title="Trip Board" onPress={() => router.push(`/board/${trip.id}`)} />
        ) : (
          <JoinButton trip={trip} onRequest={() => setPanel('request')} />
        )}
      </BottomBar>
      <MenuSheet trip={trip} open={panel === 'menu'} onClose={close} />
      <RequestSheet trip={trip} open={panel === 'request'} onClose={close} />
      <CohostSheet trip={trip} open={panel === 'cohost'} onClose={close} />
    </View>
  );
}

function DarkHeader({ trip, onMenu }: { trip: Trip; onMenu?: () => void }) {
  const { top } = useSafeAreaInsets();
  const save = useSaveTrip();
  return (
    <View
      style={{
        paddingTop: top + 6,
        paddingBottom: 58,
        paddingHorizontal: space.screen,
        backgroundColor: colors.headerDark,
      }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <BackButton dark />
        {onMenu ? (
          <IconButton dark icon="ellipsis-horizontal" label="Trip actions" onPress={onMenu} />
        ) : (
          <IconButton
            dark
            icon={trip.saved ? 'bookmark' : 'bookmark-outline'}
            label={trip.saved ? 'Unsave trip' : 'Save trip'}
            onPress={() => save.mutate({ id: trip.id, saved: !trip.saved })}
          />
        )}
      </View>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 10,
          marginTop: 14,
        }}
      >
        <Text display accessibilityRole="header" style={[styles.h1, { color: colors.brandInk }]}>
          {trip.title}
        </Text>
        {trip.tag && <Pill label={trip.tag} />}
      </View>
      <Text style={{ marginTop: 6, fontSize: 14, color: '#d5d9d6' }}>
        {formatWindow(trip.departs_at, trip.window_ends_at, trip.timezone)}
      </Text>
    </View>
  );
}

/** Round buttons for the host: Invite, Manage with the number waiting, and Travellers. */
function HostShortcuts({ trip }: { trip: Trip }) {
  const { data: pending = [] } = useQuery({
    queryKey: ['manage', trip.id, 'requests'],
    queryFn: async () =>
      unwrap(
        await api.GET('/v1/trips/{trip_id}/requests', {
          params: { path: { trip_id: trip.id }, query: { status: 'pending' } },
        }),
      ),
  });
  const manage = (tab: string) => () =>
    router.push({ pathname: '/manage/[id]', params: { id: trip.id, tab } });
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
      {webUrl !== '' && (
        <Shortcut icon="person-add-outline" label="Invite" onPress={() => shareTrip(trip.id)} />
      )}
      <Shortcut
        icon="settings-outline"
        label="Manage"
        count={pending.length}
        onPress={manage('requests')}
      />
      <Shortcut icon="people-outline" label="Travellers" onPress={manage('travelling')} />
    </View>
  );
}

const shareTrip = (id: string) =>
  void Share.share({ message: `Join my ride on Yalla: ${webUrl}/t/${id}` });

function Shortcut({
  icon,
  label,
  count = 0,
  onPress,
}: {
  icon: IconName;
  label: string;
  count?: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={count ? `${label}, ${count} pending` : label}
      onPress={onPress}
      style={{ alignItems: 'center', gap: 6 }}
    >
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: 28,
          borderWidth: 1,
          borderColor: colors.line,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.surface,
        }}
      >
        <Icon name={icon} size={24} />
        {count > 0 && (
          <View
            style={{
              position: 'absolute',
              top: -4,
              right: -4,
              minWidth: 22,
              height: 22,
              borderRadius: 11,
              paddingHorizontal: 5,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.brand,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.brandInk }}>{count}</Text>
          </View>
        )}
      </View>
      <Text style={{ fontSize: 14, fontWeight: '600', color: colors.ink }}>{label}</Text>
    </Pressable>
  );
}

function DetailsCard({ trip }: { trip: Trip }) {
  const own = trip.ride_type === 'own_car';
  const rows: [string, ReactNode][] = [
    ['Dates', formatDay(trip.departs_at, trip.timezone)],
    ['Vehicle', vehicleText(trip)],
    [
      own ? 'Price per seat' : 'Cost per person',
      formatCost(trip.cost_per_person, trip.cost_shared),
    ],
    ['Seats left', isFull(trip) ? 'TRIP FULL' : String(trip.seats_left).padStart(2, '0')],
  ];
  return (
    <Card>
      <Text display style={styles.title}>
        Trip details
      </Text>
      {rows.map(([label, value], i) => (
        <View
          key={label}
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            gap: 16,
            paddingVertical: 10,
            borderTopWidth: i ? 1 : 0,
            borderColor: colors.line,
          }}
        >
          <Text style={styles.muted}>{label}</Text>
          <Text
            style={{
              flexShrink: 1,
              fontSize: 16,
              fontWeight: '600',
              textAlign: 'right',
              color: value === 'TRIP FULL' ? colors.danger : colors.ink,
            }}
          >
            {value}
          </Text>
        </View>
      ))}
      {own && !!trip.cost_per_person && (
        <Text style={styles.muted}>
          {trip.is_host ? 'Riders pay you directly.' : 'You pay the host directly.'}
        </Text>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
        <Pill label={trip.joining === 'approval' ? 'Host approval' : 'Instant join'} />
        {trip.cost_shared && <Pill label="Cost shared" />}
        {trip.females_only && <Pill tone="female" label="Females only" />}
      </View>
    </Card>
  );
}

function PeopleCard({ trip, onCohost }: { trip: Trip; onCohost: () => void }) {
  // The host always travels; list them first even if the API repeats them in `travellers`.
  const others = trip.travellers.filter((t) => t.id !== trip.host.id);
  const cohost = others.find((t) => t.id === trip.cohost_id);
  return (
    <Card style={{ gap: 12 }}>
      <Text display style={styles.title}>
        Travellers ({others.length + 1})
      </Text>
      {[trip.host, ...others].map((p, i) => (
        <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar name={p.name} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: colors.ink }}>
              {i === 0 && trip.is_host ? 'You' : p.name || 'Traveller'}
            </Text>
            <Text style={[styles.muted, { fontSize: 12 }]}>{i ? 'Traveller' : 'Trip host'}</Text>
          </View>
          {i === 0 && <Pill tone="host" label="Host" />}
          {p.id === cohost?.id && <Pill tone="host" label="Co-host" />}
        </View>
      ))}
      {trip.is_host && trip.status !== 'completed' && (
        <Row
          icon="person-add-outline"
          label={cohost ? `Co-host: ${cohost.name}` : 'Add Co-host'}
          onPress={onCohost}
        />
      )}
    </Card>
  );
}

function JoinButton({ trip, onRequest }: { trip: Trip; onRequest: () => void }) {
  const status = trip.my_request?.status;
  const cancel = useTripAction(async (requestId: string) =>
    unwrap(
      await api.DELETE('/v1/requests/{request_id}', {
        params: { path: { request_id: requestId } },
      }),
    ),
  );
  if (trip.my_request && status === 'pending') {
    const { id } = trip.my_request;
    return (
      <>
        <Text style={[styles.muted, { textAlign: 'center' }]}>
          Request sent. The host will decide.
        </Text>
        <Button
          title="Cancel request"
          variant="secondary"
          disabled={cancel.isPending}
          onPress={() => cancel.mutate(id)}
        />
      </>
    );
  }
  if (status === 'declined')
    return <Button disabled title="Request declined" onPress={onRequest} />;
  if (isFull(trip)) return <Button disabled title="Trip full" onPress={onRequest} />;
  if (!trip.can_request) {
    return (
      <Button
        disabled
        title={trip.females_only ? 'Females only' : 'Unavailable'}
        onPress={onRequest}
      />
    );
  }
  return (
    <Button
      title={trip.joining === 'instant' ? 'Join now' : 'Request to Join'}
      onPress={onRequest}
    />
  );
}

type SheetProps = { trip: Trip; open: boolean; onClose: () => void };

function RequestSheet({ trip, open, onClose }: SheetProps) {
  const [message, setMessage] = useState('');
  const instant = trip.joining === 'instant';
  const send = useTripAction(
    async () =>
      unwrap(
        await api.POST('/v1/trips/{trip_id}/requests', {
          params: { path: { trip_id: trip.id } },
          body: { message: message.trim() || null },
        }),
      ),
    onClose,
  );
  return (
    <Sheet open={open} title={instant ? 'Join this trip' : 'Request to Join'} onClose={onClose}>
      <Text style={styles.muted}>
        Interested in joining {trip.host.name.split(' ')[0] || 'the host'}’s trip to{' '}
        {trip.to_place.name}? If it is your first time with this host, check their profile before
        you travel.
      </Text>
      <TextInput
        style={[styles.input, { minHeight: 100, textAlignVertical: 'top' }]}
        multiline
        maxLength={1024}
        placeholder="Send the host a message with any requests you may have (optional)."
        placeholderTextColor={colors.subtle}
        accessibilityLabel="Message to the host"
        onChangeText={setMessage}
      />
      <Button
        title={instant ? 'Join now' : 'Send Request'}
        disabled={send.isPending}
        onPress={() => send.mutate(undefined)}
      />
    </Sheet>
  );
}

function MenuSheet({ trip, open, onClose }: SheetProps) {
  const mute = useTripAction(async () => {
    const params = { path: { trip_id: trip.id } };
    ensureOk(
      trip.muted
        ? await api.DELETE('/v1/trips/{trip_id}/mute', { params })
        : await api.PUT('/v1/trips/{trip_id}/mute', { params }),
    );
  }, onClose);
  return (
    <Sheet open={open} title="Trip actions" onClose={onClose}>
      <View>
        <Row
          first
          icon={trip.muted ? 'notifications-outline' : 'notifications-off-outline'}
          label={trip.muted ? 'Unmute Notifications' : 'Mute Notifications'}
          onPress={() => mute.mutate(undefined)}
        />
        {webUrl !== '' && (
          <Row
            icon="share-outline"
            label="Share this trip"
            onPress={() => {
              onClose();
              shareTrip(trip.id);
            }}
          />
        )}
        {trip.is_host && trip.status !== 'completed' && (
          <Row
            icon="create-outline"
            label="Edit Trip Details"
            onPress={() => {
              onClose();
              router.push(`/edit/${trip.id}`);
            }}
          />
        )}
      </View>
    </Sheet>
  );
}

function CohostSheet({ trip, open, onClose }: SheetProps) {
  const others = trip.travellers.filter((t) => t.id !== trip.host.id);
  const set = useTripAction(async (userId: string | null) => {
    const params = { path: { trip_id: trip.id } };
    unwrap(
      userId
        ? await api.PUT('/v1/trips/{trip_id}/cohost', { params, body: { user_id: userId } })
        : await api.DELETE('/v1/trips/{trip_id}/cohost', { params }),
    );
  }, onClose);
  return (
    <Sheet open={open} title="Add Co-host" onClose={onClose}>
      {others.length === 0 ? (
        <Text style={styles.muted}>Travellers appear here once you accept requests.</Text>
      ) : (
        <View>
          {others.map((t, i) => (
            <Row
              key={t.id}
              first={i === 0}
              icon="person-outline"
              label={t.name || 'Traveller'}
              value={t.id === trip.cohost_id ? 'Co-host' : undefined}
              onPress={set.isPending ? undefined : () => set.mutate(t.id)}
            />
          ))}
        </View>
      )}
      {trip.cohost_id && (
        <Button
          title="Remove co-host"
          variant="danger"
          disabled={set.isPending}
          onPress={() => set.mutate(null)}
        />
      )}
    </Sheet>
  );
}
