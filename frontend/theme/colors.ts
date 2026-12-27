export const palette = {
  primary: '#2E7D32',
  primaryDark: '#1B5E20',
  primaryLight: '#E8F5E9',
  accent: '#8BC34A',
  background: '#F8FAF8',
  white: '#FFFFFF',
  warning: '#F59E0B',
  error: '#DC2626',
  text: '#1F2937',
  textSecondary: '#6B7280',
  border: '#D1D5DB',
  overlay: 'rgba(0,0,0,0.45)',
} as const;

export type ThemeColors = {
  primary: string;
  primaryDark: string;
  primaryLight: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  textSecondary: string;
  border: string;
  warning: string;
  error: string;
  onPrimary: string;
  tabBar: string;
  tabBarBorder: string;
  inputBackground: string;
  card: string;
  /** Filled primary controls. White text meets 4.5:1. */
  primaryButton: string;
  /** Labels and initials on `primaryLight`. */
  onPrimaryLight: string;
  /** Filled danger controls. White text meets 4.5:1. */
  danger: string;
  /** Input, chip and checkbox borders. Meets 3:1 against the field fill. */
  borderStrong: string;
};

export const lightColors: ThemeColors = {
  primary: palette.primary,
  primaryDark: palette.primaryDark,
  primaryLight: palette.primaryLight,
  accent: palette.accent,
  background: palette.background,
  surface: palette.white,
  text: palette.text,
  textSecondary: palette.textSecondary,
  border: palette.border,
  warning: '#B45309',
  error: palette.error,
  onPrimary: palette.white,
  tabBar: palette.white,
  tabBarBorder: palette.border,
  inputBackground: palette.white,
  card: palette.white,
  primaryButton: palette.primary,
  onPrimaryLight: palette.primaryDark,
  danger: palette.error,
  borderStrong: '#6B7280',
};

export const darkColors: ThemeColors = {
  primary: '#43A047',
  primaryDark: palette.primary,
  primaryLight: '#1B3A1C',
  accent: palette.accent,
  background: '#0F1410',
  surface: '#1A221B',
  text: '#F3F4F6',
  textSecondary: '#9CA3AF',
  border: '#374151',
  warning: palette.warning,
  error: '#F87171',
  onPrimary: palette.white,
  tabBar: '#1A221B',
  tabBarBorder: '#374151',
  inputBackground: '#252F27',
  card: '#1A221B',
  primaryButton: '#2E7D32',
  onPrimaryLight: '#A5D6A7',
  danger: '#B91C1C',
  borderStrong: '#7C8591',
};
