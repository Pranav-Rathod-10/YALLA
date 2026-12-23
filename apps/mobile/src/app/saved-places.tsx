import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';

import { BackHeader } from '../components/Header';
import { Icon } from '../components/Icon';
import { PlacePicker } from '../components/PlacePicker';
import { Text } from '../components/Text';
import { Button, Card, ListState, styles } from '../components/ui';
import { api, ensureOk, unwrap } from '../lib/api';
import { showError } from '../lib/toast';
import { colors, space } from '../theme';

const ALWAYS = ['home', 'work'];
const title = (label: string) => label.charAt(0).toUpperCase() + label.slice(1);

/** Home, work and other named places. AI assistants use them too: "from my home". */
export default function SavedPlaces() {
  const client = useQueryClient();
  const [picking, setPicking] = useState<string | null>(null);
  const [name, setName] = useState('');
  const places = useQuery({
    queryKey: ['me', 'places'],
    queryFn: async () => unwrap(await api.GET('/v1/me/places')),
  });
  const change = useMutation({
    mutationFn: async ({ label, placeId }: { label: string; placeId: string | null }) => {
      const params = { path: { label } };
      ensureOk(
        placeId === null
          ? await api.DELETE('/v1/me/places/{label}', { params })
          : await api.PUT('/v1/me/places/{label}', { params, body: { place_id: placeId } }),
      );
    },
    onSuccess: () => {
      setName('');
      // Home is also on the profile, so everything under `me` is refreshed.
      void client.invalidateQueries({ queryKey: ['me'] });
    },
    onError: showError,
  });
  const saved = places.data ?? [];
  const labels = [...ALWAYS, ...saved.map((s) => s.label).filter((l) => !ALWAYS.includes(l))];
  return (
    <View style={styles.page}>
      <BackHeader title="Saved places" />
      <ScrollView
        contentContainerStyle={{ gap: 14, padding: space.screen }}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.muted}>
          Name the places you travel between. An AI assistant you connect understands them too, like
          “from my home”.
        </Text>
        <ListState query={places} what="your places">
          <Card style={{ paddingVertical: 4 }}>
            {labels.map((label, i) => {
              const place = saved.find((s) => s.label === label)?.place;
              return (
                <View
                  key={label}
                  style={{
                    minHeight: 64,
                    flexDirection: 'row',
                    alignItems: 'center',
                    borderTopWidth: i ? 1 : 0,
                    borderColor: colors.line,
                  }}
                >
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setPicking(label)}
                    style={{ flex: 1, paddingVertical: 8 }}
                  >
                    <Text style={{ fontSize: 16, fontWeight: '600', color: colors.ink }}>
                      {title(label)}
                    </Text>
                    <Text numberOfLines={1} style={styles.muted}>
                      {place?.address ?? 'Add a place'}
                    </Text>
                  </Pressable>
                  {place && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${label}`}
                      disabled={change.isPending}
                      onPress={() => change.mutate({ label, placeId: null })}
                      style={{
                        width: 44,
                        height: 44,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon name="close" color={colors.muted} />
                    </Pressable>
                  )}
                </View>
              );
            })}
          </Card>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              accessibilityLabel="Name of another place"
              placeholder="Another place, e.g. gym"
              placeholderTextColor={colors.subtle}
              maxLength={40}
              value={name}
              onChangeText={setName}
            />
            <Button
              title="Add"
              variant="secondary"
              disabled={!name.trim()}
              onPress={() => setPicking(name.trim())}
            />
          </View>
        </ListState>
      </ScrollView>
      <PlacePicker
        title={title(picking ?? '')}
        open={picking !== null}
        onClose={() => setPicking(null)}
        onPick={(p) => p.place && picking && change.mutate({ label: picking, placeId: p.place.id })}
      />
    </View>
  );
}
