import type { components } from '@yalla/api-client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';

import { ChoiceRow } from '../../components/ChoiceRow';
import { PlacePicker } from '../../components/PlacePicker';
import { PointField } from '../../components/PointField';
import { Button, Card, Chip, Screen, styles } from '../../components/ui';
import { api, unwrap } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { showError } from '../../lib/toast';
import { useMe } from '../../lib/useMe';

type Patch = components['schemas']['MeUpdate'];

const GENDERS = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'other', label: 'Other' },
  { value: 'undisclosed', label: 'Not said' },
] as const;

const label = [styles.muted, { fontWeight: '600', marginBottom: 6 }] as const;
const count = (n: number, what: string) => `${n} ${what}${n === 1 ? '' : 's'}`;

/** Who you are, your numbers, and signing out. */
export default function Profile() {
  const qc = useQueryClient();
  const { setSession } = useAuth();
  const { data: me } = useMe();
  /** What the person typed; null means the saved name. */
  const [typed, setTyped] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const save = useMutation({
    mutationFn: async (body: Patch) => unwrap(await api.PATCH('/v1/me', { body })),
    onSuccess: () => {
      setTyped(null);
      void qc.invalidateQueries();
    },
    onError: showError,
  });

  const name = (typed ?? me?.name ?? '').trim();
  return (
    <Screen>
      <ScrollView
        style={{ marginTop: 48 }}
        contentContainerStyle={{ paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.h1}>Profile</Text>
        {me && (
          <>
            <Card>
              <Text style={styles.title}>{me.name || 'Add your name'}</Text>
              <Text style={styles.muted}>{me.phone ?? me.email}</Text>
              <View style={styles.row}>
                <Chip label={count(me.trips_count, 'trip')} />
                <Chip label={count(me.buddies_count, 'co-traveller')} />
                {me.car_confirmed_at && <Chip label="Offers own car" />}
              </View>
            </Card>
            <Card>
              <Text style={label}>Name</Text>
              <TextInput
                style={styles.input}
                accessibilityLabel="Name"
                maxLength={80}
                value={typed ?? me.name}
                onChangeText={setTyped}
              />
              {name !== '' && name !== me.name && (
                <View style={{ marginBottom: 12 }}>
                  <Button
                    title="Save name"
                    disabled={save.isPending}
                    onPress={() => save.mutate({ name })}
                  />
                </View>
              )}
              <ChoiceRow
                label="Gender"
                options={GENDERS}
                value={me.gender}
                onChange={(gender) => save.mutate({ gender })}
              />
              <Text style={label}>Home</Text>
              <PointField
                label="Home"
                value={me.home_place ? { place: me.home_place, name: me.home_place.name } : null}
                onPress={() => setPicking(true)}
              />
            </Card>
          </>
        )}
        <View style={{ gap: 12 }}>
          <Button title="About" variant="secondary" onPress={() => router.push('/about')} />
          <Button title="Log out" variant="secondary" onPress={() => void setSession(null)} />
        </View>
      </ScrollView>
      <PlacePicker
        title="Home"
        open={picking}
        onClose={() => setPicking(false)}
        onPick={(point) => point.place && save.mutate({ home_place_id: point.place.id })}
      />
    </Screen>
  );
}
