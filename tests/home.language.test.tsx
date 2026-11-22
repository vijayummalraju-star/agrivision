import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import HomeTab from '@/app/(tabs)/index';
import i18n, { SUPPORTED_LOCALES } from '@/src/i18n';
import en from '@/src/i18n/locales/en.json';
import { useSettingsStore } from '@/src/store/settingsStore';

jest.mock('expo-router', () => ({
  router: { navigate: jest.fn(), push: jest.fn(), replace: jest.fn() },
}));

jest.mock('@/src/hooks/useAuth', () => {
  const saveProfile = jest.fn(async () => undefined);
  return {
    useAuth: () => ({
      profile: null,
      saveProfile,
    }),
  };
});

jest.mock('@/src/hooks/useNetwork', () => ({
  useNetwork: () => ({ isConnected: true, type: 'wifi' }),
}));

jest.mock('@/src/hooks/usePhotoPicker', () => ({
  usePhotoPicker: () => ({ busy: null, denied: null, failed: false, pick: jest.fn() }),
}));

jest.mock('@/src/hooks/useScans', () => ({
  useRecentScans: () => ({
    data: { scans: [], fromCache: false },
    isLoading: false,
    isError: false,
    refetch: jest.fn(),
  }),
  useScanCount: () => ({ data: 0, refetch: jest.fn() }),
}));

jest.mock('@/src/hooks/usePlants', () => ({
  usePlants: () => ({ data: [], isLoading: false, refetch: jest.fn() }),
}));

jest.mock('@/src/hooks/useDiseases', () => ({
  useDiseaseLibrary: () => ({ data: { diseases: [] }, isLoading: false, refetch: jest.fn() }),
}));

const safeArea = {
  insets: { top: 0, bottom: 0, left: 0, right: 0 },
  frame: { x: 0, y: 0, width: 320, height: 640 },
};

function collectText(node: unknown, seen = new Set<unknown>(), out: string[] = []): string[] {
  if (typeof node === 'string' || typeof node === 'number') {
    out.push(String(node));
    return out;
  }
  if (node == null || typeof node !== 'object' || seen.has(node)) return out;
  seen.add(node);
  const current = node as {
    children?: unknown;
    props?: { children?: unknown; accessibilityLabel?: unknown };
  };
  if (typeof current.props?.accessibilityLabel === 'string') out.push(current.props.accessibilityLabel);
  for (const bucket of [current.children, current.props?.children]) {
    if (typeof bucket === 'string' || typeof bucket === 'number') out.push(String(bucket));
    else if (Array.isArray(bucket)) bucket.forEach((child) => collectText(child, seen, out));
    else collectText(bucket, seen, out);
  }
  return out;
}

describe('home language switcher', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    useSettingsStore.setState({ locale: null });
  });

  it('offers the supported locale codes and wraps their labels', async () => {
    const view = await render(
      <SafeAreaProvider initialMetrics={safeArea}>
        <HomeTab />
      </SafeAreaProvider>,
    );

    const text = collectText(view.root);
    const languageAt = text.indexOf(en.settings.language);
    const scanAt = text.indexOf(en.scan.camera);
    expect(languageAt).toBeGreaterThan(-1);
    expect(scanAt).toBeGreaterThan(languageAt);

    const english = screen.getByRole('radio', { name: SUPPORTED_LOCALES[0]?.label });
    expect(StyleSheet.flatten(english.parent?.props.style).flexWrap).toBe('wrap');
    expect(english.parent?.props.accessibilityLabel).toBe(en.settings.language);

    const radios = screen.getAllByRole('radio');
    expect(radios.map((radio) => radio.props.accessibilityLabel)).toEqual(
      SUPPORTED_LOCALES.map((item) => item.label),
    );

    for (const item of SUPPORTED_LOCALES) {
      await act(async () => {
        fireEvent.press(screen.getByRole('radio', { name: item.label }));
      });
      expect(useSettingsStore.getState().locale).toBe(item.code);
    }
  });
});
