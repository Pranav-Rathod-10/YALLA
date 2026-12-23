/**
 * Design tokens from docs/spec/frontend-spec.md section 4. The phone app uses these directly.
 * The web app has the same values in globals.css, and a web test fails when the two differ.
 */
export const colors = {
  brand: '#2f9e5e',
  brandInk: '#ffffff',
  brandTint: '#d7efe0',
  brandDeep: '#1f6b3f',
  brandPressed: '#1d7a47',
  ink: '#141816',
  muted: '#5b625e',
  subtle: '#7a817c',
  line: '#e3e7e3',
  surfaceGray: '#f1f2f1',
  surface: '#ffffff',
  timePill: '#2f6df6',
  warnFill: '#f6a93b',
  warnInk: '#3b2500',
  heartOn: '#e0405a',
  femaleBg: '#fde7f1',
  femaleInk: '#a3185f',
  frozenBg: '#ece6fb',
  frozenInk: '#4a3a8a',
  headerDark: '#2a3238',
  statusPendingBg: '#fdf0d5',
  statusPendingInk: '#8a5a00',
  statusAcceptedBg: '#dff3e6',
  statusAcceptedInk: '#1f6b3f',
  statusDeclinedBg: '#f7dcdc',
  statusDeclinedInk: '#8a1f1f',
  danger: '#b3261e',
  dangerLine: '#e0b4b4',
} as const;

/** The prototype's avatar colours, a little darker so white letters stay readable (4.5:1). */
export const avatarColors = [
  '#2f7a58',
  '#5c65bd',
  '#ad5632',
  '#a5467f',
  '#3476ad',
  '#766821',
  '#5a6a74',
] as const;

const sum = (text: string) => [...text].reduce((n, c) => n + (c.codePointAt(0) ?? 0), 0);

/** The same person gets the same colour everywhere. */
export const avatarColor = (name: string): string => avatarColors[sum(name) % avatarColors.length]!;

/** First letter for an avatar; "?" when there is no name. */
export const initial = (name: string): string => name.trim().charAt(0).toUpperCase() || '?';

export const concertGradients = [
  ['#ff7a59', '#8e2de2'],
  ['#00c6ff', '#0072ff'],
  ['#f7971e', '#d4145a'],
] as const;

/** Banner colours of the n-th concert card. */
export const concertGradient = (index: number) =>
  concertGradients[index % concertGradients.length]!;
