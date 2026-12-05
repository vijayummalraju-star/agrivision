import type { ReactElement, ReactNode } from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { Alert, StyleSheet } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { router } from 'expo-router';
import i18n from '@/src/i18n';
import en from '@/src/i18n/locales/en.json';
import { cancelAllReminders } from '@/src/services/notifications';
import { useSettingsStore } from '@/src/store/settingsStore';
import OnboardingScreen from '@/app/onboarding/index';
import ProfileTab from '@/app/(tabs)/profile';
import SettingsScreen from '@/app/settings/index';

jest.mock('@/src/components/ui/Screen', () => {
  const React = require('react') as typeof import('react');
  const { View: RNView } = require('react-native') as typeof import('react-native');
  return {
    Screen: ({ children }: { children?: ReactNode }) => React.createElement(RNView, null, children),
  };
});

jest.mock('react-native-safe-area-context', () => {
  const React = require('react') as typeof import('react');
  const { View: RNView } = require('react-native') as typeof import('react-native');
  return {
    SafeAreaProvider: ({ children }: { children?: ReactNode }) => children,
    SafeAreaView: ({ children, ...props }: { children?: ReactNode }) =>
      React.createElement(RNView, props, children),
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

jest.mock('@/src/hooks/useNetwork', () => ({
  useNetwork: () => ({ isConnected: true, type: null }),
}));

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => ({}),
}));

jest.mock('@/src/hooks/useAuth', () => {
  const deleteAccount = jest.fn(async () => undefined);
  const logout = jest.fn(async () => undefined);
  const saveProfile = jest.fn(async () => undefined);
  return {
    useAuth: () => ({
      logout,
      deleteAccount,
      saveProfile,
      login: jest.fn(async () => undefined),
      register: jest.fn(async () => ({ needsConfirmation: false })),
      user: { id: 'user-1', email: 'ada@example.com' },
      profile: { display_name: 'Ada' },
    }),
  };
});

jest.mock('@/src/services/notifications', () => ({
  cancelAllReminders: jest.fn(async () => undefined),
  ensureNotificationPermissions: jest.fn(async () => true),
}));

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
});

function renderScreen(ui: ReactElement) {
  return render(ui);
}

function renderSettings() {
  return renderScreen(
    <QueryClientProvider client={queryClient}>
      <SettingsScreen />
    </QueryClientProvider>,
  );
}

describe('account screens', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    useSettingsStore.setState({
      notificationsEnabled: true,
      locale: null,
      themePreference: 'system',
    });
    jest.clearAllMocks();
  });

  it('sizes onboarding pages from the carousel and exposes each step', async () => {
    const view = await renderScreen(<OnboardingScreen />);
    fireEvent(view.getByTestId('onboarding-carousel'), 'layout', {
      nativeEvent: { layout: { width: 288, height: 320, x: 0, y: 0 } },
    });

    expect(view.getByText('Step 1 of 3')).toBeTruthy();
    await waitFor(() => {
      expect(view.getByTestId('onboarding-slide-scan').props.style).toEqual({ width: 288, height: 320 });
    });

    const step = view.getByRole('button', { name: /Scan a plant/ });
    const stepStyle = StyleSheet.flatten(step.props.style);
    expect(stepStyle.minWidth).toBe(48);
    expect(stepStyle.minHeight).toBe(48);

    fireEvent.press(view.getByText(en.onboarding.skip));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/(auth)/login'));
  });

  it('makes the notifications row a 48dp switch and confirms account deletion twice', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const view = await renderSettings();

    const toggle = view.getByRole('switch', { name: en.settings.notifications });
    const toggleStyle = StyleSheet.flatten(toggle.props.style);
    expect(toggleStyle.minHeight).toBe(48);

    fireEvent.press(toggle);
    await waitFor(() => expect(cancelAllReminders).toHaveBeenCalledTimes(1));

    fireEvent.press(view.getByText(en.settings.deleteAccount));
    const firstButtons = alert.mock.calls[0]?.[2];
    expect(firstButtons?.some((button) => button.text === en.common.continue)).toBe(true);
    expect(firstButtons?.some((button) => button.text === en.settings.deleteAccount)).toBe(false);

    const { useAuth } = jest.requireMock('@/src/hooks/useAuth') as {
      useAuth: () => { deleteAccount: jest.Mock };
    };
    firstButtons?.find((button) => button.text === en.common.continue)?.onPress?.();
    const secondButtons = alert.mock.calls[1]?.[2];
    await secondButtons?.find((button) => button.style === 'destructive')?.onPress?.();
    expect(useAuth().deleteAccount).toHaveBeenCalledTimes(1);

    alert.mockRestore();
  });

  it('offers a dedicated Profile sign-out button and waits for confirmation', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    try {
      const { useAuth } = jest.requireMock('@/src/hooks/useAuth') as {
        useAuth: () => { logout: jest.Mock };
      };
      const view = await renderScreen(<ProfileTab />);
      await fireEvent.press(view.getByRole('button', { name: en.settings.signOut }));

      expect(useAuth().logout).not.toHaveBeenCalled();
      expect(alert).toHaveBeenCalledWith(
        en.settings.signOut,
        en.settings.signOutConfirm,
        expect.any(Array),
      );
      const buttons = alert.mock.calls[0]?.[2];
      await act(async () => {
        buttons?.find((button) => button.text === en.settings.signOut)?.onPress?.();
      });
      expect(useAuth().logout).toHaveBeenCalledTimes(1);
    } finally {
      alert.mockRestore();
    }
  });

  it('marks profile navigation as singular so a double tap does not stack the screen', async () => {
    const view = await renderScreen(<ProfileTab />);
    const settings = view.getByText(en.profile.items.settings.title);
    fireEvent.press(settings);
    fireEvent.press(settings);
    expect(router.push).toHaveBeenCalledTimes(2);
    expect(router.push).toHaveBeenCalledWith('/settings', { dangerouslySingular: true });
  });
});
