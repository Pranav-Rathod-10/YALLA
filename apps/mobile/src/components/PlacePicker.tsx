import type { Place } from '@yalla/api-client';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { FlatList, Modal, Pressable, TextInput, View } from 'react-native';

import { api, unwrap } from '../lib/api';
import { currentPosition } from '../lib/location';
import { useDebounced } from '../lib/useDebounced';
import { colors } from '../theme';
import { IconButton } from './Header';
import { Text } from './Text';
import { styles } from './ui';

/** A picked end of a route: one of our places, or the phone's position. */
export type Point = { name: string; place?: Place; near?: string };

type Props = {
  title: string;
  open: boolean;
  onClose: () => void;
  onPick: (point: Point) => void;
  /** Offer "Current location". Off where a real place is needed, e.g. posting a trip. */
  allowCurrent?: boolean;
};

/** Location sheet (spec 8.1): type a place and pick a suggestion, or use GPS. */
export function PlacePicker({ title, open, onClose, onPick, allowCurrent = false }: Props) {
  return (
    <Modal
      visible={open}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      {open && (
        <Picker title={title} allowCurrent={allowCurrent} onClose={onClose} onPick={onPick} />
      )}
    </Modal>
  );
}

function Picker({ title, allowCurrent, onClose, onPick }: Omit<Props, 'open'>) {
  const [text, setText] = useState('');
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const q = useDebounced(text.trim());
  const search = useQuery({
    queryKey: ['places', q],
    enabled: q.length > 0,
    queryFn: async () => unwrap(await api.GET('/v1/places/search', { params: { query: { q } } })),
  });

  // Results for the first letters must not be tappable once more has been typed.
  const waiting = search.isPending || q !== text.trim();

  const pick = (point: Point) => {
    onPick(point);
    onClose();
  };
  const useGps = async () => {
    setLocating(true);
    setError(null);
    try {
      pick({ name: 'Current location', near: await currentPosition() });
    } catch (e) {
      setError((e as Error).message);
      setLocating(false);
    }
  };

  return (
    <View style={{ flex: 1, padding: 18, backgroundColor: colors.surface }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 }}>
        <Text display style={{ flex: 1, fontSize: 20, fontWeight: '700', color: colors.ink }}>
          {title}
        </Text>
        <IconButton icon="close" label="Close" onPress={onClose} />
      </View>
      <TextInput
        style={styles.input}
        placeholder="Search a place"
        placeholderTextColor={colors.subtle}
        accessibilityLabel="Location"
        autoFocus
        autoCorrect={false}
        // No `value`: writing it back while someone types fast lost letters on iOS.
        onChangeText={setText}
      />
      {allowCurrent && (
        <Pressable
          accessibilityRole="button"
          disabled={locating}
          onPress={() => void useGps()}
          style={{ minHeight: 44, justifyContent: 'center' }}
        >
          <Text style={{ color: colors.timePill, fontSize: 17, fontWeight: '600' }}>
            {locating ? 'Finding you…' : 'Current location using GPS'}
          </Text>
        </Pressable>
      )}
      {error && <Text style={{ color: colors.danger, marginVertical: 8 }}>{error}</Text>}
      {q.length > 0 && (
        <FlatList
          data={waiting ? [] : (search.data ?? [])}
          keyExtractor={(p) => p.id}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              onPress={() => pick({ name: item.name, place: item })}
              style={{ paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.line }}
            >
              <Text style={{ fontSize: 17, color: colors.ink }}>{item.name}</Text>
              <Text style={styles.muted} numberOfLines={1}>
                {item.address}
              </Text>
            </Pressable>
          )}
          ListEmptyComponent={
            <Text style={[styles.muted, { paddingVertical: 12 }]}>
              {waiting
                ? 'Searching…'
                : search.isError
                  ? 'Could not load places. Try again.'
                  : 'No matches. Try another place name.'}
            </Text>
          }
        />
      )}
    </View>
  );
}
