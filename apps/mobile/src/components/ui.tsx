import type { Schemas } from '@yalla/api-client';
import { requestStatusLabel } from '@yalla/shared';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Switch as NativeSwitch, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, radius, space } from '../theme';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const BUTTON = {
  primary: { bg: colors.brand, ink: colors.brandInk, line: colors.brand },
  secondary: { bg: colors.surface, ink: colors.ink, line: colors.line },
  danger: { bg: colors.surface, ink: colors.danger, line: colors.dangerLine },
} as const;

export function Button({
  title,
  label,
  onPress,
  disabled,
  variant = 'primary',
  style,
}: {
  title: string;
  /** What a screen reader says, when the title alone is not clear. */
  label?: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: keyof typeof BUTTON;
  style?: ViewStyle;
}) {
  const { bg, ink, line } = BUTTON[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        {
          minHeight: 48,
          paddingHorizontal: 18,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: radius.button,
          borderWidth: 1,
          borderColor: line,
          backgroundColor: bg,
          opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
        },
        style,
      ]}
    >
      <Text style={{ color: ink, fontWeight: '600', fontSize: 16, textAlign: 'center' }}>
        {title}
      </Text>
    </Pressable>
  );
}

const PILL = {
  tag: [colors.surfaceGray, colors.muted],
  time: [colors.timePill, colors.brandInk],
  female: [colors.femaleBg, colors.femaleInk],
  warn: [colors.warnFill, colors.warnInk],
  host: ['#eaf0fe', colors.timePill],
  pending: [colors.statusPendingBg, colors.statusPendingInk],
  accepted: [colors.statusAcceptedBg, colors.statusAcceptedInk],
  declined: [colors.statusDeclinedBg, colors.statusDeclinedInk],
  cancelled: [colors.surfaceGray, colors.muted],
} as const;

/** Small rounded label. */
export function Pill({ label, tone = 'tag' }: { label: string; tone?: keyof typeof PILL }) {
  const [backgroundColor, color] = PILL[tone];
  return (
    <View
      style={{
        backgroundColor,
        borderRadius: radius.pill,
        paddingHorizontal: 12,
        paddingVertical: 5,
      }}
    >
      <Text style={{ color, fontSize: 12, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

export const StatusPill = ({ status }: { status: Schemas['RequestStatus'] }) => (
  <Pill label={requestStatusLabel[status]} tone={status} />
);

export function EmptyState({
  title,
  text,
  action,
}: {
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <View style={{ alignItems: 'center', gap: 8, paddingVertical: 44, paddingHorizontal: 18 }}>
      <Text
        display
        style={{ fontSize: 18, fontWeight: '600', color: colors.ink, textAlign: 'center' }}
      >
        {title}
      </Text>
      {text && <Text style={[styles.muted, { textAlign: 'center' }]}>{text}</Text>}
      {action && <View style={{ marginTop: 10 }}>{action}</View>}
    </View>
  );
}

/** What a list shows while it is loading, when it failed, or when it is empty. */
export function ListState({
  query,
  what,
  children,
}: {
  query: { isPending: boolean; isError: boolean; refetch: () => unknown };
  /** For "Could not load {what}". */
  what: string;
  children: ReactNode;
}) {
  if (query.isPending) return <EmptyState title="Loading…" />;
  if (!query.isError) return children;
  return (
    <EmptyState
      title={`Could not load ${what}`}
      text="Check your connection and try again."
      action={<Button title="Try again" onPress={() => void query.refetch()} />}
    />
  );
}

/** A labelled on/off switch. */
export function SwitchRow({
  label,
  text,
  value,
  onChange,
  disabled,
  light,
}: {
  label: string;
  text?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  /** White words, for dark backgrounds. */
  light?: boolean;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Text
          style={{ fontSize: 16, fontWeight: '600', color: light ? colors.brandInk : colors.ink }}
        >
          {label}
        </Text>
        {text && <Text style={[styles.muted, light && { color: '#d5d9d6' }]}>{text}</Text>}
      </View>
      <NativeSwitch
        accessibilityLabel={label}
        value={value}
        disabled={disabled}
        onValueChange={onChange}
        trackColor={{ true: colors.brand, false: light ? '#8a938e' : colors.line }}
        ios_backgroundColor={light ? '#8a938e' : colors.line}
        style={{ borderRadius: 16, alignSelf: 'center' }}
      />
    </View>
  );
}

/** One line of a list: icon, words, value, arrow. */
export function Row({
  icon,
  label,
  value,
  text,
  first,
  onPress,
}: {
  icon?: IconName;
  label: string;
  value?: string;
  text?: string;
  /** No line above. */
  first?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={value ? `${label}: ${value}` : label}
      disabled={!onPress}
      onPress={onPress}
      style={{
        minHeight: 52,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 8,
        borderTopWidth: first ? 0 : 1,
        borderColor: colors.line,
      }}
    >
      {icon && <Icon name={icon} color={colors.brand} />}
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 16, fontWeight: '500', color: colors.ink }}>{label}</Text>
        {text && <Text style={styles.muted}>{text}</Text>}
      </View>
      {value && (
        <Text numberOfLines={1} style={{ maxWidth: '55%', fontSize: 15, color: colors.muted }}>
          {value}
        </Text>
      )}
      {onPress && <Icon name="chevron-forward" size={18} color={colors.subtle} />}
    </Pressable>
  );
}

/** Bar with the main buttons, fixed at the bottom of a screen. */
export function BottomBar({ children }: { children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <View
      style={{
        gap: 10,
        paddingTop: 12,
        paddingHorizontal: space.screen,
        paddingBottom: Math.max(bottom, 16),
        backgroundColor: colors.surfaceGray,
        borderTopWidth: 1,
        borderColor: colors.line,
      }}
    >
      {children}
    </View>
  );
}

export const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.surfaceGray },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  title: { fontSize: 17, fontWeight: '600', color: colors.ink },
  h1: { fontSize: 26, fontWeight: '700', color: colors.ink },
  muted: { color: colors.muted, fontSize: 14 },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.button,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 48,
    fontSize: 16,
    fontFamily: fonts.regular,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
});
