import type { Alert } from '@yalla/api-client';
import { alertTarget, formatAlertDate } from '@yalla/shared';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';

import { Avatar } from '../components/Avatar';
import { BackHeader } from '../components/Header';
import { Text } from '../components/Text';
import { EmptyState, ListState, styles } from '../components/ui';
import { api } from '../lib/api';
import { useAlerts } from '../lib/queries';
import { colors, space } from '../theme';

/** Every alert so far, newest first (spec 7.8). Opening the screen marks them read. */
export default function Alerts() {
  const client = useQueryClient();
  const alerts = useAlerts();
  // Alerts that were unread when the screen opened stay highlighted while it is open.
  const [fresh, setFresh] = useState<Set<string> | null>(null);
  if (alerts.data && fresh === null) {
    setFresh(new Set(alerts.data.filter((a) => a.read_at === null).map((a) => a.id)));
  }
  useEffect(() => {
    if (!fresh?.size) return;
    // Quiet on failure: they simply stay unread until next time.
    void api
      .POST('/v1/me/alerts/read')
      .then(() => client.invalidateQueries({ queryKey: ['alerts'] }))
      .catch(() => {});
  }, [fresh, client]);
  return (
    <View style={styles.page}>
      <BackHeader title="Alerts" />
      <FlatList
        style={{ backgroundColor: colors.surface }}
        data={alerts.data ?? []}
        keyExtractor={(a) => a.id}
        refreshing={alerts.isRefetching}
        onRefresh={() => void alerts.refetch()}
        renderItem={({ item }) => <AlertRow alert={item} fresh={fresh?.has(item.id) ?? false} />}
        ListEmptyComponent={
          <ListState query={alerts} what="alerts">
            <EmptyState title="No alerts yet" text="Requests and replies will show up here." />
          </ListState>
        }
      />
    </View>
  );
}

function AlertRow({ alert, fresh }: { alert: Alert; fresh: boolean }) {
  const target = alertTarget(alert);
  const name = alert.actor?.name;
  return (
    <Pressable
      accessibilityRole={target ? 'button' : undefined}
      accessibilityHint={fresh ? 'New' : undefined}
      disabled={!target}
      onPress={() => target && router.push(`/${target.screen}/${target.tripId}`)}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 12,
        paddingHorizontal: space.screen,
        borderBottomWidth: 1,
        borderColor: colors.line,
        backgroundColor: fresh ? '#eff9f3' : colors.surface,
      }}
    >
      <Avatar name={name ?? 'Yalla'} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontSize: 16, color: colors.ink }}>
          {name && <Text style={{ fontWeight: '700' }}>{name} </Text>}
          {alert.text}
        </Text>
        <Text style={[styles.muted, { fontSize: 12 }]}>{formatAlertDate(alert.created_at)}</Text>
      </View>
    </Pressable>
  );
}
