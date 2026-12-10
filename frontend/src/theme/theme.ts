import { MD3LightTheme } from 'react-native-paper';

export const COLORS = {
  primary: '#0D9488',
  primaryDark: '#0F766E',
  primaryLight: '#CCFBF1',
  secondary: '#0F172A',
  secondaryLight: '#334155',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceVariant: '#F1F5F9',
  border: '#CBD5E1',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  success: '#16A34A',
  successLight: '#DCFCE7',
  warning: '#D97706',
  warningLight: '#FEF3C7',
  error: '#DC2626',
  errorLight: '#FEE2E2',
  assistedBanner: '#FEF3C7',
  assistedBorder: '#D97706',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const TYPOGRAPHY = {
  h1: { fontSize: 26, fontWeight: '700' as const, color: COLORS.textPrimary },
  h2: { fontSize: 21, fontWeight: '700' as const, color: COLORS.textPrimary },
  h3: { fontSize: 18, fontWeight: '600' as const, color: COLORS.textPrimary },
  bodyLarge: { fontSize: 17, fontWeight: '500' as const, color: COLORS.textPrimary },
  body: { fontSize: 15, fontWeight: '400' as const, color: COLORS.textPrimary },
  caption: { fontSize: 13, fontWeight: '500' as const, color: COLORS.textSecondary },
  amountLarge: { fontSize: 28, fontWeight: '800' as const, color: COLORS.secondary },
} as const;

export const paperTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: COLORS.primary,
    secondary: COLORS.secondary,
    background: COLORS.background,
    surface: COLORS.surface,
    error: COLORS.error,
  },
};
