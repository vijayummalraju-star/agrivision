import type { NativeStackNavigationOptions } from 'expo-router';
import type { ThemeColors } from '@/src/theme';

/** Opaque header shared by the root stack and the auth stack. */
export function stackHeaderOptions(colors: ThemeColors, backLabel: string): NativeStackNavigationOptions {
  return {
    headerStyle: { backgroundColor: colors.background },
    headerShadowVisible: false,
    headerTintColor: colors.primary,
    headerTitleStyle: { color: colors.text },
    // The native header has no font-scale cap; a huge system font would crowd the title.
    headerTitleAllowFontScaling: false,
    headerBackTitle: backLabel,
    // Chevron only, so a long translated back label cannot cover the title.
    headerBackButtonDisplayMode: 'minimal',
    headerTitleAlign: 'left',
    contentStyle: { backgroundColor: colors.background },
  };
}
