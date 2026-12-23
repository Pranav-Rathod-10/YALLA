import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { colors } from '../theme';
import { Button, styles } from './ui';

type Props = {
  placeholder: string;
  sendLabel: string;
  maxLength?: number;
  /** Resolves once sent. The text stays in the box if it rejects, so nothing is lost. */
  onSend: (text: string) => Promise<unknown>;
};

/** One message with a send button: chat, a query, or a reply. */
export function MessageBox({ placeholder, sendLabel, maxLength = 1000, onSend }: Props) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    try {
      await onSend(text.trim());
      setText('');
    } catch {
      // The caller has already told the user.
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
      <TextInput
        style={[styles.input, { flex: 1, marginBottom: 0, maxHeight: 120, fontSize: 16 }]}
        multiline
        maxLength={maxLength}
        placeholder={placeholder}
        placeholderTextColor={colors.textSubtle}
        accessibilityLabel={placeholder}
        value={text}
        onChangeText={setText}
      />
      <Button title={sendLabel} disabled={busy || !text.trim()} onPress={() => void send()} />
    </View>
  );
}
