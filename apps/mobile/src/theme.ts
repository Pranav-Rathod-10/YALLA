/** Colours come from the package shared with the web app, so both look the same. */
export { colors } from '@yalla/shared';

export const radius = { card: 18, button: 14, sheet: 34, pill: 999 } as const;
export const space = { screen: 18 } as const;

/** One family per weight: React Native cannot make a loaded font bolder by itself. */
export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  display: 'SpaceGrotesk_600SemiBold',
  displayBold: 'SpaceGrotesk_700Bold',
} as const;

/** Room to leave under a tab's content so the floating tab bar never covers it. */
export const TAB_BAR_SPACE = 130;
