import type { TripRequest } from '@yalla/api-client';
import { formatWhen } from '@yalla/shared';
import { Pressable, View } from 'react-native';

import { useDecide } from '../lib/queries';
import { colors } from '../theme';
import { Avatar } from './Avatar';
import { Text } from './Text';
import { Button, Card, StatusPill, styles } from './ui';

type Props = { request: TripRequest; direction: 'sent' | 'received'; onOpen?: () => void };

const bold = { fontWeight: '700' } as const;

/** One request, as on the web: who, which trip, when, status, and Decline / Accept. */
export function RequestRow({ request: r, direction, onOpen }: Props) {
  const decide = useDecide();
  const sent = direction === 'sent';
  const requester = r.requester.name || 'Someone';
  return (
    <Card style={{ padding: 14, gap: 12 }}>
      <Pressable
        accessibilityRole={onOpen ? 'button' : undefined}
        disabled={!onOpen}
        onPress={onOpen}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
      >
        <Avatar name={sent ? r.host.name : requester} />
        <View style={{ flex: 1, gap: 2 }}>
          {sent ? (
            <Text numberOfLines={1} style={[{ fontSize: 16, color: colors.ink }, bold]}>
              {r.trip_title}
            </Text>
          ) : (
            <Text style={{ fontSize: 16, color: colors.ink }}>
              <Text style={bold}>{requester}</Text> wants to join{' '}
              <Text style={bold}>{r.trip_title}</Text>
            </Text>
          )}
          <Text style={[styles.muted, { fontSize: 12 }]}>{formatWhen(r.created_at)}</Text>
        </View>
        <StatusPill status={r.status} />
      </Pressable>
      {r.message && <Text style={styles.muted}>“{r.message}”</Text>}
      {!sent && r.status === 'pending' && (
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Button
            title="Decline"
            label={`Decline ${requester}`}
            variant="secondary"
            style={{ flex: 1 }}
            disabled={decide.isPending}
            onPress={() => decide.mutate({ id: r.id, status: 'declined' })}
          />
          <Button
            title="Accept"
            label={`Accept ${requester}`}
            style={{ flex: 1 }}
            disabled={decide.isPending}
            onPress={() => decide.mutate({ id: r.id, status: 'accepted' })}
          />
        </View>
      )}
    </Card>
  );
}
