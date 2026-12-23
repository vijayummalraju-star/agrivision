import { useEffect, useState } from 'react';
import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { router, Stack, ThemeProvider, useRootNavigationState, useSegments, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { I18nextProvider, useTranslation } from 'react-i18next';
import { ScreenErrorBoundary } from '@/src/components/navigation/ScreenErrorBoundary';
import { resolveAuthRedirect } from '@/src/components/navigation/authRedirect';
import { stackHeaderOptions } from '@/src/components/navigation/stackHeaderOptions';
import i18n, { setAppLanguage } from '@/src/i18n';
import { useAuthBootstrap } from '@/src/hooks/useAuth';
import { useAuthLink } from '@/src/hooks/useAuthLink';
import { useLocale } from '@/src/hooks/useLocale';
import { useNetwork } from '@/src/hooks/useNetwork';
import { useOfflineSync } from '@/src/hooks/useOfflineSync';
import { useReminderRestore } from '@/src/hooks/useReminderRestore';
import { useTheme } from '@/src/hooks/useTheme';
import { installErrorReporting, setErrorScreen } from '@/src/services/errorReporting';
import { queryClient } from '@/src/services/queryClient';
import { useAuthStore } from '@/src/store/authStore';
import { useSettingsStore } from '@/src/store/settingsStore';
import 'react-native-reanimated';

export function ErrorBoundary(props: ErrorBoundaryProps) {
  return <ScreenErrorBoundary {...props} />;
}

void SplashScreen.preventAutoHideAsync();
installErrorReporting();

/**
 * Keeps signed-out users on the auth screens and signed-in users out of them.
 * A verified recovery session stays on the password reset screen.
 */
function useAuthGuard(ready: boolean) {
  const segments = useSegments() as string[];
  const navigationReady = Boolean(useRootNavigationState()?.key);
  const signedIn = useAuthStore((s) => Boolean(s.session));
  const passwordRecovery = useAuthStore((s) => s.passwordRecovery);
  const root = segments[0];
  const child = segments[1];

  useEffect(() => {
    const decision = resolveAuthRedirect({
      ready,
      navigationReady,
      signedIn,
      passwordRecovery,
      root,
      child,
    });
    if (decision.type === 'login') {
      // Close any open private screens so "back" cannot return to them.
      if (router.canDismiss()) router.dismissAll();
      router.replace('/(auth)/login');
    } else if (decision.type === 'reset-password') {
      router.replace('/(auth)/reset-password');
    } else if (decision.type === 'tabs') {
      router.replace('/(tabs)');
    }
  }, [ready, navigationReady, signedIn, passwordRecovery, root, child]);
}

/** True once saved settings (language, theme) were read from the device. */
function useSettingsReady(): boolean {
  const [ready, setReady] = useState(() => useSettingsStore.persist.hasHydrated());

  useEffect(() => {
    const done = () => setReady(true);
    const unsubscribe = useSettingsStore.persist.onFinishHydration(done);
    if (useSettingsStore.persist.hasHydrated()) done();
    // Never keep the splash screen up because settings could not be read.
    const timeout = setTimeout(done, 2000);
    return () => {
      unsubscribe();
      clearTimeout(timeout);
    };
  }, []);

  return ready;
}

function RootNavigator() {
  const { t } = useTranslation();
  const { colors, isDark } = useTheme();
  const locale = useLocale();
  const { isConnected } = useNetwork();
  const initialized = useAuthStore((s) => s.initialized);
  const signedIn = useAuthStore((s) => Boolean(s.session));
  const settingsReady = useSettingsReady();
  const ready = initialized && settingsReady;
  const screenName = (useSegments() as string[]).join('/');

  useAuthBootstrap();
  useAuthLink();
  useAuthGuard(ready);
  useOfflineSync(signedIn);
  useReminderRestore(ready);

  useEffect(() => {
    setErrorScreen(screenName);
  }, [screenName]);

  useEffect(() => {
    setAppLanguage(locale);
  }, [locale]);

  useEffect(() => {
    // Lets paused requests continue as soon as the connection is back.
    onlineManager.setOnline(isConnected);
  }, [isConnected]);

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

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

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={stackHeaderOptions(colors, t('common.back'))}
        unstable_screenErrorBoundary={ScreenErrorBoundary}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding/index" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="scan/capture" dangerouslySingular options={{ title: t('titles.capture') }} />
        <Stack.Screen name="scan/preview" dangerouslySingular options={{ title: t('titles.preview') }} />
        <Stack.Screen name="scan/analyzing" dangerouslySingular options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="scan/result/[id]" dangerouslySingular options={{ title: t('titles.result') }} />
        <Stack.Screen name="plants/new" dangerouslySingular options={{ title: t('titles.plantNew') }} />
        <Stack.Screen name="plants/[id]" dangerouslySingular options={{ title: t('titles.plant') }} />
        <Stack.Screen name="plants/edit/[id]" dangerouslySingular options={{ title: t('titles.plantEdit') }} />
        <Stack.Screen name="plants/timeline/[id]" dangerouslySingular options={{ title: t('titles.timeline') }} />
        <Stack.Screen name="diseases/index" dangerouslySingular options={{ title: t('titles.diseases') }} />
        <Stack.Screen name="diseases/[id]" dangerouslySingular options={{ title: t('titles.disease') }} />
        <Stack.Screen name="assistant/index" dangerouslySingular options={{ title: t('titles.assistant') }} />
        <Stack.Screen name="assistant/[id]" dangerouslySingular options={{ title: t('titles.chat') }} />
        <Stack.Screen name="reminders/index" dangerouslySingular options={{ title: t('titles.reminders') }} />
        <Stack.Screen name="reminders/new" dangerouslySingular options={{ title: t('titles.reminderNew') }} />
        <Stack.Screen name="reminders/edit/[id]" dangerouslySingular options={{ title: t('titles.reminderEdit') }} />
        <Stack.Screen name="weather/index" dangerouslySingular options={{ title: t('titles.weather') }} />
        <Stack.Screen name="experts/index" dangerouslySingular options={{ title: t('titles.experts') }} />
        <Stack.Screen name="settings/index" dangerouslySingular options={{ title: t('titles.settings') }} />
        <Stack.Screen name="settings/edit-profile" dangerouslySingular options={{ title: t('titles.editProfile') }} />
        <Stack.Screen name="settings/change-password" dangerouslySingular options={{ title: t('titles.changePassword') }} />
        <Stack.Screen name="settings/feedback" dangerouslySingular options={{ title: t('titles.feedback') }} />
        <Stack.Screen name="legal/privacy" dangerouslySingular options={{ title: t('titles.privacy') }} />
        <Stack.Screen name="legal/terms" dangerouslySingular options={{ title: t('titles.terms') }} />
        <Stack.Screen name="legal/about" dangerouslySingular options={{ title: t('titles.about') }} />
        <Stack.Screen name="+not-found" options={{ title: t('titles.notFound') }} />
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <RootNavigator />
      </I18nextProvider>
    </QueryClientProvider>
  );
}
