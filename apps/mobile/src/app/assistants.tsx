import { assistantDid, assistantMay, formatWhen } from '@yalla/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ScrollView, View } from 'react-native';

import { BackHeader } from '../components/Header';
import { Text } from '../components/Text';
import { Button, Card, EmptyState, ListState, Row, styles } from '../components/ui';
import { api, ensureOk, unwrap } from '../lib/api';
import { showError } from '../lib/toast';
import { space } from '../theme';

/** AI assistants the person connected: what each may do, what it did, and Disconnect. */
export default function Assistants() {
  const client = useQueryClient();
  const assistants = useQuery({
    queryKey: ['assistants'],
    queryFn: async () => unwrap(await api.GET('/v1/me/agents')),
  });
  const block = useMutation({
    mutationFn: async ({ clientId, blocked }: { clientId: string; blocked: boolean }) => {
      const params = { query: { client_id: clientId } };
      ensureOk(
        blocked
          ? await api.DELETE('/v1/me/agents', { params })
          : await api.PUT('/v1/me/agents', { params }),
      );
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['assistants'] }),
    onError: showError,
  });
  const { agents = [], actions = [] } = assistants.data ?? {};
  return (
    <View style={styles.page}>
      <BackHeader title="AI assistants" />
      <ScrollView contentContainerStyle={{ gap: 14, padding: space.screen, paddingBottom: 40 }}>
        {agents.length === 0 && (
          <ListState query={assistants} what="your assistants">
            <EmptyState
              title="No assistants connected"
              text="When you connect an AI assistant to Yalla, you can see what it does and disconnect it here."
            />
          </ListState>
        )}
        {agents.map((agent) => (
          <Card key={agent.client_id} style={{ gap: 8 }}>
            <Text display style={styles.title}>
              {agent.name}
            </Text>
            <Text style={styles.muted}>
              {agent.disconnected
                ? 'Disconnected. It cannot do anything in Yalla.'
                : `Can ${agent.scopes.map((s) => assistantMay[s] ?? s).join(', ')}.`}
            </Text>
            <Text style={styles.muted}>Last used {formatWhen(agent.last_used_at)}</Text>
            <Button
              title={agent.disconnected ? 'Allow again' : 'Disconnect'}
              variant={agent.disconnected ? 'secondary' : 'danger'}
              disabled={block.isPending}
              onPress={() =>
                block.mutate({ clientId: agent.client_id, blocked: !agent.disconnected })
              }
            />
          </Card>
        ))}
        {actions.length > 0 && (
          <>
            <Text display accessibilityRole="header" style={styles.title}>
              What they did
            </Text>
            <Card style={{ paddingVertical: 4 }}>
              {actions.map((a, i) => (
                <Row
                  key={a.id}
                  first={i === 0}
                  label={assistantDid[a.tool] ?? a.tool}
                  value={formatWhen(a.created_at)}
                />
              ))}
            </Card>
          </>
        )}
      </ScrollView>
    </View>
  );
}
