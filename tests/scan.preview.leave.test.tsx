import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import PreviewScreen from '@/app/scan/preview';
import en from '@/src/i18n/locales/en.json';
import i18n from '@/src/i18n';
import { useAuthStore } from '@/src/store/authStore';
import { useScanSessionStore } from '@/src/store/scanSessionStore';

jest.mock('@/src/hooks/useResponsiveWidth', () => ({
  useResponsiveWidth: () => ({
    windowWidth: 360,
    windowHeight: 640,
    contentWidth: 328,
    wide: false,
    columns: 1,
  }),
}));

jest.mock('@/src/components/ui/Screen', () => {
  const React = require('react');
  const { View, ScrollView } = require('react-native');
  return {
    Screen: ({
      children,
      scroll,
      footer,
    }: {
      children: React.ReactNode;
      scroll?: boolean;
      footer?: React.ReactNode;
    }) => React.createElement(scroll ? ScrollView : View, null, children, footer),
  };
});

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    navigate: jest.fn(),
    dismissAll: jest.fn(),
    canDismiss: jest.fn(() => false),
    canGoBack: jest.fn(() => true),
  },
  useNavigation: () => ({ setOptions: jest.fn() }),
  Redirect: () => null,
  useLocalSearchParams: () => ({}),
  useFocusEffect: (effect: () => void | (() => void)) => {
    const bucket = globalThis as {
      __agriLeavePreview?: () => void;
    };
    bucket.__agriLeavePreview = () => {
      const cleanup = effect();
      if (typeof cleanup === 'function') cleanup();
    };
  },
}));

jest.mock('@/src/hooks/useAiConsent', () => ({
  useAiConsent: () =>
    (globalThis as { __agriConsent?: { hasConsent: boolean; grant: () => Promise<void> } }).__agriConsent,
}));

jest.mock('expo-network', () => ({
  useNetworkState: () => ({ isConnected: true, isInternetReachable: true }),
}));

jest.mock('@/src/hooks/usePlants', () => ({
  usePlants: () => ({ data: [] }),
  usePlant: () => ({ data: null }),
}));

describe('preview leave during consent', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    useAuthStore.getState().setSession({ user: { id: 'user-1' } } as never);
    useScanSessionStore.getState().clear();
    jest.clearAllMocks();
  });

  it('does not open analysis after the preview is left while consent is still saving', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    (globalThis as { __agriConsent?: { hasConsent: boolean; grant: () => Promise<void> } }).__agriConsent = {
      hasConsent: false,
      grant: () => gate,
    };
    useScanSessionStore.getState().setPending({ uri: 'file://leaf.jpg', width: 1000, height: 2000 });

    await render(<PreviewScreen />);
    fireEvent.press(screen.getByRole('checkbox', { name: en.consent.agree }));
    fireEvent.press(screen.getByRole('button', { name: en.scan.analyze }));
    (globalThis as { __agriLeavePreview?: () => void }).__agriLeavePreview?.();
    await act(async () => {
      release();
      await gate;
    });

    expect(router.push).not.toHaveBeenCalled();
  });
});
