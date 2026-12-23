import { useColorScheme } from 'react-native';

const light = {
  dark: false,
  bg: '#F1F5EC',
  surface: '#FFFFFF',
  ink: '#16261B',
  muted: '#56655A',
  line: '#DAE3D3',
  primary: '#17693A',
  onPrimary: '#FFFFFF',
  soft: '#DDEFD9',
  onSoft: '#12522D',
  danger: '#B3261E',
};
const dark: typeof light = {
  dark: true,
  bg: '#0F1511',
  surface: '#1A221C',
  ink: '#EAF2E8',
  muted: '#9DAD9F',
  line: '#2F3B31',
  primary: '#7CD992',
  onPrimary: '#0B2413',
  soft: '#213C29',
  onSoft: '#B5EBC0',
  danger: '#FF8A80',
};

export type Theme = typeof light;
export const useTheme = () => (useColorScheme() === 'dark' ? dark : light);

/** Title typeface. Body text uses the system one. */
export const display = 'BricolageGrotesque_700Bold';

export type Tint = { bg: string; fg: string };
export const leaf: Tint = { bg: '#17693A', fg: '#FFFFFF' };

const produce: Tint[] = [
  { bg: '#C93A22', fg: '#FFFFFF' }, // tomato
  { bg: '#FFD84D', fg: '#16261B' }, // lemon
  { bg: '#5B2A6E', fg: '#FFFFFF' }, // aubergine
  { bg: '#F6922E', fg: '#16261B' }, // orange
  { bg: '#9CCB4A', fg: '#16261B' }, // lettuce
  { bg: '#2F4B9B', fg: '#FFFFFF' }, // blueberry
];

/** Every group keeps the same colour on every phone, because it comes from its id. */
export function groupTint(groupId: string): Tint {
  let sum = 0;
  for (const c of groupId) sum = (sum * 31 + c.charCodeAt(0)) >>> 0;
  return produce[sum % produce.length];
}
