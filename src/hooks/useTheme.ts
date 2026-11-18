import { useColorScheme } from 'react-native';
import { darkColors, lightColors, type ThemeColors } from '@/src/theme';
import { useSettingsStore, type ThemePreference } from '@/src/store/settingsStore';

export function useTheme(): { colors: ThemeColors; isDark: boolean; preference: ThemePreference } {
  const system = useColorScheme();
  const preference = useSettingsStore((s) => s.themePreference);

  const isDark =
    preference === 'dark' || (preference === 'system' && system === 'dark');

  return {
    colors: isDark ? darkColors : lightColors,
    isDark,
    preference,
  };
}