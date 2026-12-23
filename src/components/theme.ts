import { useColorScheme } from 'react-native';

const light = {
  dark: false,
  bg: '#F7F2E8',
  surface: '#FFFFFF',
  ink: '#2E2418',
  muted: '#6B5D49',
  line: '#E5DAC5',
  primary: '#735D39',
  onPrimary: '#FFFFFF',
  soft: '#EDE1C8',
  onSoft: '#54421F',
  danger: '#A8301F',
};
const dark: typeof light = {
  dark: true,
  bg: '#17130D',
  surface: '#231D15',
  ink: '#F3EBDD',
  muted: '#B5A68E',
  line: '#3D3325',
  primary: '#DCC192',
  onPrimary: '#2A1F0C',
  soft: '#3B2F1D',
  onSoft: '#EBD6AE',
  danger: '#FF9B86',
};

export type Theme = typeof light;
export const useTheme = () => (useColorScheme() === 'dark' ? dark : light);

/** Title typeface. Body text uses the system one. */
export const display = 'BricolageGrotesque_700Bold';

export type Tint = { bg: string; fg: string };
export const toast: Tint = { bg: '#735D39', fg: '#FFFFFF' };

const toasted: Tint[] = [
  { bg: '#9C5A3C', fg: '#FFFFFF' }, // terracotta
  { bg: '#D8C49C', fg: '#2E2418' }, // beige
  { bg: '#5B4330', fg: '#FFFFFF' }, // chocolate
  { bg: '#C2935A', fg: '#2E2418' }, // caramel
  { bg: '#87713F', fg: '#FFFFFF' }, // khaki
  { bg: '#686340', fg: '#FFFFFF' }, // olive
];

/** Every group keeps the same colour on every phone, because it comes from its id. */
export function groupTint(groupId: string): Tint {
  let sum = 0;
  for (const c of groupId) sum = (sum * 31 + c.charCodeAt(0)) >>> 0;
  return toasted[sum % toasted.length];
}
