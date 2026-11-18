import { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { I18nextProvider } from 'react-i18next';
import i18n, { setAppLanguage } from '@/src/i18n';
import { useAuth } from '@/src/hooks/useAuth';
import { useOfflineSync } from '@/src/hooks/useOfflineSync';
import { useTheme } from '@/src/hooks/useTheme';
import { useSettingsStore } from '@/src/store/settingsStore';
import 'react-native-reanimated';

export { ErrorBoundary } from 'expo-router';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
});

function RootProviders() {
  const { colors, isDark } = useTheme();
  const locale = useSettingsStore((s) => s.locale);
  const { initialized, session } = useAuth();
  useOfflineSync(Boolean(session));

  useEffect(() => {
    setAppLanguage(locale);
  }, [locale]);

  useEffect(() => {
    if (initialized) {
      void SplashScreen.hideAsync();
    }
  }, [initialized]);

  const navTheme = {
    dark: isDark,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
      notification: colors.accent,
    },
    fonts: {
      regular: { fontFamily: 'System', fontWeight: '400' as const },
      medium: { fontFamily: 'System', fontWeight: '500' as const },
      bold: { fontFamily: 'System', fontWeight: '700' as const },
      heavy: { fontFamily: 'System', fontWeight: '800' as const },
    },
  };

  if (!initialized) {
    return null;
  }

  return (
  <ThemeProvider value={navTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerTintColor: colors.primary, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding/index" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="scan/capture" options={{ title: 'Capture' }} />
        <Stack.Screen name="scan/preview" options={{ title: 'Preview' }} />
        <Stack.Screen name="scan/analyzing" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="scan/result/[id]" options={{ title: 'Scan results' }} />
        <Stack.Screen name="plants/[id]" options={{ title: 'Plant' }} />
        <Stack.Screen name="plants/new" options={{ title: 'Add plant' }} />
        <Stack.Screen name="diseases/index" options={{ title: 'Disease library' }} />
        <Stack.Screen name="diseases/[id]" options={{ title: 'Disease' }} />
        <Stack.Screen name="assistant/index" options={{ title: 'Field assistant' }} />
        <Stack.Screen name="settings/index" options={{ title: 'Settings' }} />
        <Stack.Screen name="+not-found" />
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  if (!loaded) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <RootProviders />
      </I18nextProvider>
    </QueryClientProvider>
  );
}