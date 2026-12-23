import type { Place, Schemas } from '@yalla/api-client';
import {
  fromIsoDate,
  isComplete,
  longDay,
  MAX_SEATS,
  MIN_SEATS,
  windowText,
  type PostTripForm,
} from '@yalla/shared';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { useMe } from '../lib/queries';
import { colors, space } from '../theme';
import { CheckpointsField } from './CheckpointsField';
import { DateSheet } from './DateSheet';
import { DepartureSheet } from './DepartureSheet';
import { BackHeader, IconButton } from './Header';
import { Icon, type IconName } from './Icon';
import { OwnCarFields } from './OwnCarFields';
import { PlacePicker, type Point } from './PlacePicker';
import { Segmented } from './Segmented';
import { Text } from './Text';
import { BottomBar, Button, Card, styles, SwitchRow } from './ui';

const RIDE_TYPES: { value: Schemas['RideType']; label: string }[] = [
  { value: 'cab', label: 'Share a cab' },
  { value: 'own_car', label: 'My own car' },
];
const JOINING: { value: Schemas['Joining']; label: string }[] = [
  { value: 'approval', label: 'Host approval' },
  { value: 'instant', label: 'Instant join' },
];
const JOINING_HELP = {
  approval: 'Travellers send a request. You review and accept or decline each one.',
  instant: 'Anyone can join straight away until all seats are filled.',
};

const toPoint = (place: Place): Point => ({ name: place.name, place });

type Props = {
  title: string;
  right?: ReactNode;
  initial: PostTripForm;
  /** An existing trip keeps its ride type. */
  editing?: boolean;
  submitLabel: string;
  busy: boolean;
  onSubmit: (form: PostTripForm) => void;
};

/** The form behind Post a trip and Edit trip (spec 7.5, 7.13). */
export function TripForm({ title, right, initial, editing, submitLabel, busy, onSubmit }: Props) {
  const { data: me } = useMe();
  const [form, setForm] = useState(initial);
  const [tried, setTried] = useState(false);
  const [picking, setPicking] = useState<'from' | 'to' | 'date' | 'time' | null>(null);
  const change = (patch: Partial<PostTripForm>) => setForm((f) => ({ ...f, ...patch }));
  const { rideType, from, to, date, departure, seats } = form;
  const ownCar = rideType === 'own_car';
  const max = MAX_SEATS[rideType];
  const noun = ownCar ? 'car' : 'cab';
  const close = () => setPicking(null);

  return (
    <View style={styles.page}>
      <BackHeader title={title} right={right} />
      <ScrollView
        style={{ flex: 1 }}
        // Scrolls the box you are typing in above the keyboard.
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ gap: 12, padding: space.screen, paddingBottom: 28 }}
        keyboardShouldPersistTaps="handled"
      >
        {!editing && (
          <Segmented
            label="Ride type"
            options={RIDE_TYPES}
            value={rideType}
            onChange={(type) => change({ rideType: type, seats: Math.min(seats, MAX_SEATS[type]) })}
          />
        )}
        <FormRow
          icon="flag-outline"
          label="Destination"
          value={to?.name}
          onPress={() => setPicking('to')}
        />
        <FormRow
          icon="location-outline"
          label="Starting from"
          value={from?.name}
          onPress={() => setPicking('from')}
        />
        <FormRow
          icon="calendar-outline"
          label="Date"
          value={date ? longDay(fromIsoDate(date)) : undefined}
          onPress={() => setPicking('date')}
        />
        <FormRow
          icon="time-outline"
          label="Departure time"
          value={departure ? windowText(departure.startMin, departure.windowMin) : undefined}
          onPress={() => setPicking('time')}
        />
        {from && to && (
          <CheckpointsField
            from={toPoint(from)}
            to={toPoint(to)}
            value={form.checkpoints.map(toPoint)}
            onChange={(points) =>
              change({ checkpoints: points.flatMap((p) => (p.place ? [p.place] : [])) })
            }
          />
        )}
        <Card style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Text style={{ flex: 1, fontSize: 16, fontWeight: '600', color: colors.ink }}>
              Seats available
            </Text>
            <IconButton
              icon="remove"
              label="Fewer seats"
              onPress={() => change({ seats: Math.max(MIN_SEATS, seats - 1) })}
            />
            <Text
              display
              accessibilityLabel={`${seats} seats`}
              style={{ minWidth: 22, fontSize: 20, textAlign: 'center', color: colors.ink }}
            >
              {seats}
            </Text>
            <IconButton
              icon="add"
              label="More seats"
              onPress={() => change({ seats: Math.min(max, seats + 1) })}
            />
          </View>
          <Text style={styles.muted}>
            You + {seats} will be sitting in the {noun}. Maximum {max} seats per {noun}.
          </Text>
        </Card>
        {ownCar && (
          <OwnCarFields
            price={form.price === null ? '' : String(form.price)}
            onPrice={(p) => change({ price: p === '' ? null : Number(p) })}
            car={form.car}
            onCar={(car) => change({ car })}
            confirmed={editing || !me || me.car_confirmed_at ? undefined : form.carConfirmed}
            onConfirmed={(carConfirmed) => change({ carConfirmed })}
          />
        )}
        <View style={{ gap: 8 }}>
          <Text style={{ fontSize: 16, fontWeight: '600', color: colors.ink }}>Joining</Text>
          <Segmented
            label="Joining"
            options={JOINING}
            value={form.joining}
            onChange={(joining) => change({ joining })}
          />
          <Text style={styles.muted}>{JOINING_HELP[form.joining]}</Text>
        </View>
        <Card>
          <SwitchRow
            label="Females only"
            text="Only women can request to join. Your trip shows a Females only label on the Trips page."
            value={form.femalesOnly}
            onChange={(femalesOnly) => change({ femalesOnly })}
          />
        </Card>
        {!ownCar && (
          <Card>
            <SwitchRow
              label="Share cost"
              text="The total cost is split equally among travellers and shown on the trip before anyone requests."
              value={form.shareCost}
              onChange={(shareCost) => change({ shareCost })}
            />
          </Card>
        )}
      </ScrollView>
      <BottomBar>
        {tried && !isComplete(form) && (
          <Text accessibilityRole="alert" style={{ textAlign: 'center', color: colors.danger }}>
            {ownCar
              ? 'Add your places, date, departure time and a price to post.'
              : 'Add destination, starting point, date and departure time to post.'}
          </Text>
        )}
        <Button
          title={submitLabel}
          disabled={busy}
          onPress={() => {
            setTried(true);
            if (isComplete(form)) onSubmit(form);
          }}
        />
      </BottomBar>
      <PlacePicker
        title={picking === 'to' ? 'Destination' : 'Starting from'}
        open={picking === 'from' || picking === 'to'}
        onClose={close}
        onPick={(p) => p.place && change(picking === 'to' ? { to: p.place } : { from: p.place })}
      />
      <DateSheet
        open={picking === 'date'}
        value={date}
        onClose={close}
        onPick={(d) => change({ date: d })}
      />
      <DepartureSheet
        open={picking === 'time'}
        value={departure}
        onClose={close}
        onDone={(d) => change({ departure: d })}
      />
    </View>
  );
}

/** Tappable row that opens a sheet. The label shrinks above the value once it is chosen. */
function FormRow({
  icon,
  label,
  value,
  onPress,
}: {
  icon: IconName;
  label: string;
  value?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}: ${value}` : label}
      onPress={onPress}
      style={{
        minHeight: 64,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 16,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.line,
        backgroundColor: colors.surface,
      }}
    >
      <Icon name={icon} size={24} color={colors.brand} />
      <View style={{ flex: 1 }}>
        {value ? (
          <>
            <Text style={{ fontSize: 12, color: colors.subtle }}>{label}</Text>
            <Text numberOfLines={1} style={{ fontSize: 16, fontWeight: '600', color: colors.ink }}>
              {value}
            </Text>
          </>
        ) : (
          <Text style={{ fontSize: 16, color: colors.muted }}>{label}</Text>
        )}
      </View>
      <Icon name="chevron-forward" size={18} color={colors.subtle} />
    </Pressable>
  );
}
