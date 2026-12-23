import { StyleSheet, Text as NativeText, type TextProps } from 'react-native';

import { fonts } from '../theme';

/** Text in the app's fonts: `fontWeight` picks the Inter weight, `display` uses Space Grotesk. */
export function Text({ style, display, ...rest }: TextProps & { display?: boolean }) {
  const { fontWeight, ...flat } = StyleSheet.flatten(style) ?? {};
  const weight = fontWeight === 'bold' ? 700 : Number(fontWeight ?? 400) || 400;
  const fontFamily = display
    ? weight >= 700
      ? fonts.displayBold
      : fonts.display
    : weight >= 700
      ? fonts.bold
      : weight >= 600
        ? fonts.semibold
        : weight >= 500
          ? fonts.medium
          : fonts.regular;
  return <NativeText {...rest} style={[flat, { fontFamily }]} />;
}
