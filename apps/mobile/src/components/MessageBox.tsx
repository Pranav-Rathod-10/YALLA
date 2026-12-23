import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { colors } from '../theme';
import { Icon } from './Icon';
import { Button, styles } from './ui';

type Props = {
  placeholder: string;
  sendLabel: string;
  maxLength?: number;
  /** Chat look: round box and a round green send button. */
  round?: boolean;
  /** Resolves once sent. The text stays in the box if it rejects, so nothing is lost. */
  onSend: (text: string) => Promise<unknown>;
};

/** One message with a send button: chat, a query, or a reply. */
export function MessageBox({ placeholder, sendLabel, maxLength = 1000, round, onSend }: Props) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const disabled = busy || !text.trim();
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
        style={[
          styles.input,
          { flex: 1, maxHeight: 120 },
          round && { borderRadius: 24, paddingHorizontal: 18, paddingTop: 13 },
        ]}
        multiline
        maxLength={maxLength}
        placeholder={placeholder}
        placeholderTextColor={colors.subtle}
        accessibilityLabel={placeholder}
        value={text}
        onChangeText={setText}
      />
      {round ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={sendLabel}
          disabled={disabled}
          onPress={() => void send()}
          style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.brand,
            opacity: disabled ? 0.5 : 1,
          }}
        >
          <Icon name="send" size={19} color={colors.brandInk} />
        </Pressable>
      ) : (
        <Button title={sendLabel} disabled={disabled} onPress={() => void send()} />
      )}
    </View>
  );
}
