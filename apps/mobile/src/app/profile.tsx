import type { Schemas } from '@yalla/api-client';
import { formatAlertDate } from '@yalla/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';

import { Avatar } from '../components/Avatar';
import { ChoiceRow } from '../components/ChoiceRow';
import { BackHeader } from '../components/Header';
import { Sheet } from '../components/Sheet';
import { Text } from '../components/Text';
import { Button, Card, EmptyState, ListState, Row, styles } from '../components/ui';
import { api, unwrap } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useMe } from '../lib/queries';
import { showError } from '../lib/toast';
import { colors, space } from '../theme';

type Me = Schemas['Me'];

const GENDERS = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'other', label: 'Other' },
  { value: 'undisclosed', label: 'Not said' },
] as const;

const list = { paddingVertical: 4 } as const;

/** Your numbers, details, settings and Log out (spec 7.9). Opens from the avatar. */
export default function Profile() {
  const { setSession } = useAuth();
  const query = useMe();
  const me = query.data;
  const [editing, setEditing] = useState(false);
  if (!me) {
    return (
      <View style={styles.page}>
        <BackHeader title="Profile" />
        <ListState query={query} what="your profile">
          <EmptyState title="Profile not found" />
        </ListState>
      </View>
    );
  }
  const since = new Date(me.created_at).toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
  });
  return (
    <View style={styles.page}>
      <BackHeader title="Profile" />
      <ScrollView contentContainerStyle={{ gap: 12, padding: space.screen, paddingBottom: 40 }}>
        <Card style={{ alignItems: 'center', gap: 12, padding: 20 }}>
          <Avatar name={me.name} size={92} own />
          <View
            style={{
              flexDirection: 'row',
              alignSelf: 'stretch',
              justifyContent: 'space-around',
            }}
          >
            <Stat label="Trips" value={String(me.trips_count)} />
            <Stat label="Buddies" value={String(me.buddies_count)} />
            <Stat label="Rating" value={me.rating === null ? '–' : me.rating.toFixed(1)} />
          </View>
          <Text display style={{ fontSize: 20, color: colors.ink }}>
            {me.name || 'Add your name'}
          </Text>
          <Text style={styles.muted}>
            {me.last_trip_at
              ? `Last trip on ${formatAlertDate(me.last_trip_at)}`
              : (me.phone ?? me.email)}
          </Text>
        </Card>
        <Title text="About you" />
        <Card style={list}>
          <Row first label="Age" value={me.age === null ? 'Not set' : String(me.age)} />
          <Row label="Gender" value={GENDERS.find((g) => g.value === me.gender)?.label} />
          <Row
            label="Home base"
            value={me.home_place?.name ?? 'Not set'}
            onPress={() => router.push('/saved-places')}
          />
          <Row label="Member since" value={since} />
        </Card>
        <Title text="Settings" />
        <Card style={list}>
          <Row first label="Edit profile" onPress={() => setEditing(true)} />
          <Row label="Saved places" onPress={() => router.push('/saved-places')} />
          <Row label="AI assistants" onPress={() => router.push('/assistants')} />
          <Row label="About" onPress={() => router.push('/about')} />
        </Card>
        <Button title="Log out" variant="danger" onPress={() => void setSession(null)} />
      </ScrollView>
      <Sheet open={editing} title="Edit profile" onClose={() => setEditing(false)}>
        {editing && <EditForm me={me} onDone={() => setEditing(false)} />}
      </Sheet>
    </View>
  );
}

const Title = ({ text }: { text: string }) => (
  <Text display accessibilityRole="header" style={[styles.title, { marginTop: 6 }]}>
    {text}
  </Text>
);

const Stat = ({ label, value }: { label: string; value: string }) => (
  <View accessible style={{ alignItems: 'center' }}>
    <Text display style={{ fontSize: 20, fontWeight: '700', color: colors.ink }}>
      {value}
    </Text>
    <Text style={styles.muted}>{label}</Text>
  </View>
);

function EditForm({ me, onDone }: { me: Me; onDone: () => void }) {
  const client = useQueryClient();
  const [name, setName] = useState(me.name);
  const [gender, setGender] = useState(me.gender);
  const save = useMutation({
    mutationFn: async () =>
      unwrap(await api.PATCH('/v1/me', { body: { name: name.trim(), gender } })),
    onSuccess: () => {
      void client.invalidateQueries();
      onDone();
    },
    onError: showError,
  });
  return (
    <>
      <View style={{ gap: 6 }}>
        <Text style={[styles.muted, { fontWeight: '600' }]}>Name</Text>
        <TextInput
          style={styles.input}
          accessibilityLabel="Name"
          maxLength={80}
          defaultValue={me.name}
          onChangeText={setName}
        />
      </View>
      <ChoiceRow label="Gender" options={GENDERS} value={gender} onChange={setGender} />
      <Button
        title="Save"
        disabled={!name.trim() || save.isPending}
        onPress={() => save.mutate()}
      />
    </>
  );
}
