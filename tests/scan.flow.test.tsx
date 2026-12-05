import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { BackHandler } from 'react-native';
import i18n from '@/src/i18n';
import en from '@/src/i18n/locales/en.json';
import HistoryTab from '@/app/(tabs)/history';
import AnalyzingScreen from '@/app/scan/analyzing';
import PreviewScreen from '@/app/scan/preview';
import { scanPreviewFrame } from '@/src/components/scan/ImagePreview';
import { openScanTab } from '@/src/components/scan/openScanTab';
import { PhotoButtons } from '@/src/components/scan/PhotoButtons';
import { resetPendingPhotoRecovery, usePhotoPicker } from '@/src/hooks/usePhotoPicker';
import { analyzePlantFromImage } from '@/src/services/scans';
import { ScanCancelledError } from '@/src/utils/errors';
import { useAuthStore } from '@/src/store/authStore';
import { useOfflineStore } from '@/src/store/offlineStore';
import { useScanSessionStore } from '@/src/store/scanSessionStore';
import type { Profile } from '@/src/types/database';

jest.mock('@/src/hooks/useListContentStyle', () => ({
  useListContentStyle: () => ({ flexGrow: 1, paddingBottom: 16 }),
}));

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
    }) =>
      React.createElement(scroll ? ScrollView : View, null, children, footer),
  };
});

jest.mock('expo-router', () => {
  return {
    router: {
      push: jest.fn(),
      back: jest.fn(),
      replace: jest.fn(),
      navigate: jest.fn(),
      dismissAll: jest.fn(),
      canDismiss: jest.fn(() => true),
      canGoBack: jest.fn(() => true),
    },
    useNavigation: () => ({ setOptions: jest.fn() }),
    Redirect: () => null,
    useLocalSearchParams: () => ({}),
    useFocusEffect: (effect: () => void | (() => void)) => {
      const bucket = globalThis as {
        __agriPreviewEffect?: () => void | (() => void);
        __agriPreviewLeave?: () => void;
      };
      bucket.__agriPreviewEffect = effect;
      bucket.__agriPreviewLeave = () => {
        const cleanup = bucket.__agriPreviewEffect?.();
        if (typeof cleanup === 'function') cleanup();
      };
    },
  };
});

jest.mock('@/src/hooks/useAiConsent', () => ({
  useAiConsent: () =>
    (globalThis as { __agriConsent?: { hasConsent: boolean; grant: () => Promise<void> } }).__agriConsent ?? {
      hasConsent: true,
      grant: async () => undefined,
    },
}));

jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(),
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
  getPendingResultAsync: jest.fn(async () => null),
}));

jest.mock('expo-network', () => ({
  useNetworkState: () => ({ isConnected: true, isInternetReachable: true }),
}));

jest.mock('@/src/hooks/usePlants', () => ({
  usePlants: () => ({ data: [] }),
  usePlant: () => ({ data: null }),
}));

jest.mock('@/src/hooks/useScans', () => ({
  scanKeys: { all: ['scans'] },
  useScanHistory: () => ({
    data: { pages: [] },
    isLoading: false,
    isError: false,
    isFetching: false,
    isFetchingNextPage: false,
    hasNextPage: false,
    refetch: jest.fn(async () => undefined),
    fetchNextPage: jest.fn(),
  }),
  useDeleteScan: () => ({ mutate: jest.fn(), isPending: false }),
}));

jest.mock('@/src/services/scans', () => {
  const actual = jest.requireActual<typeof import('@/src/services/scans')>('@/src/services/scans');
  return {
    ...actual,
    analyzePlantFromImage: jest.fn(() => new Promise(() => undefined)),
  };
});

const backHandlers: Array<(event?: unknown) => boolean | null | undefined> = [];

function collectText(node: unknown, seen = new Set<unknown>(), out: string[] = []): string[] {
  if (typeof node === 'string' || typeof node === 'number') {
    out.push(String(node));
    return out;
  }
  if (node == null || typeof node !== 'object' || seen.has(node)) return out;
  seen.add(node);
  const current = node as {
    children?: unknown;
    props?: { children?: unknown; accessibilityLabel?: unknown; placeholder?: unknown };
  };
  for (const value of [current.props?.accessibilityLabel, current.props?.placeholder]) {
    if (typeof value === 'string') out.push(value);
  }
  for (const bucket of [current.children, current.props?.children]) {
    if (typeof bucket === 'string' || typeof bucket === 'number') out.push(String(bucket));
    else if (Array.isArray(bucket)) bucket.forEach((child) => collectText(child, seen, out));
    else collectText(bucket, seen, out);
  }
  return out;
}

describe('scan flow', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('en');
    resetPendingPhotoRecovery();
    useScanSessionStore.getState().clear();
    useAuthStore.getState().reset();
    useOfflineStore.getState().reset();
    backHandlers.length = 0;
    jest.clearAllMocks();
    (globalThis as { __agriConsent?: { hasConsent: boolean; grant: () => Promise<void> } }).__agriConsent = {
      hasConsent: true,
      grant: async () => undefined,
    };
    jest.mocked(router.canDismiss).mockReturnValue(true);
    jest.mocked(router.canGoBack).mockReturnValue(true);
    jest.mocked(ImagePicker.getPendingResultAsync).mockResolvedValue(null);
    jest.mocked(ImagePicker.requestCameraPermissionsAsync).mockResolvedValue({
      granted: true,
      canAskAgain: true,
    } as never);
    jest.mocked(ImagePicker.launchCameraAsync).mockResolvedValue({ canceled: true, assets: null });
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
      backHandlers.push(handler as (event?: unknown) => boolean | null | undefined);
      return { remove: jest.fn() } as never;
    });
  });

  it('caps a portrait preview to half the window and keeps a landscape photo at its real height', () => {
    expect(
      scanPreviewFrame({ windowHeight: 568, frameWidth: 288, imageWidth: 1000, imageHeight: 2000 }),
    ).toBe(284);
    expect(
      scanPreviewFrame({ windowHeight: 800, frameWidth: 320, imageWidth: 1600, imageHeight: 900 }),
    ).toBe(180);
    expect(scanPreviewFrame({ windowHeight: 568, frameWidth: 288 })).toBe(284);
  });

  it('opens the Scan tab instead of stacking another capture screen', () => {
    useScanSessionStore.getState().setPending({ uri: 'file://leaf.jpg' });
    openScanTab();
    expect(useScanSessionStore.getState().pendingUri).toBeNull();
    expect(router.dismissAll).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledWith('/(tabs)/scan');
    expect(router.push).not.toHaveBeenCalled();
  });

  it('ignores a second photo tap while the first picker is still opening', async () => {
    jest.mocked(ImagePicker.requestCameraPermissionsAsync).mockImplementation(() => new Promise(() => undefined));
    const { result } = await renderHook(() => usePhotoPicker());

    await act(async () => {
      void result.current.pick('camera');
      void result.current.pick('gallery');
    });

    expect(ImagePicker.requestCameraPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(ImagePicker.requestMediaLibraryPermissionsAsync).not.toHaveBeenCalled();
    expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
  });

  it('restores a photo the system camera returned after Android killed the app', async () => {
    jest.mocked(ImagePicker.getPendingResultAsync).mockResolvedValue({
      canceled: false,
      assets: [{ uri: 'file://recovered.jpg', width: 900, height: 1600, mimeType: 'image/jpeg' } as never],
    });
    resetPendingPhotoRecovery();

    await renderHook(() => usePhotoPicker());
    await renderHook(() => usePhotoPicker());

    await waitFor(() => {
      expect(router.push).toHaveBeenCalledTimes(1);
    });
    expect(router.push).toHaveBeenCalledWith('/scan/preview', { dangerouslySingular: true });
    expect(useScanSessionStore.getState().pendingUri).toBe('file://recovered.jpg');
    expect(useScanSessionStore.getState().height).toBe(1600);
    expect(ImagePicker.getPendingResultAsync).toHaveBeenCalledTimes(1);
  });

  it('shows a translated picker error and hides the raw system message', async () => {
    jest.mocked(ImagePicker.getPendingResultAsync).mockResolvedValue({
      code: 'E_FAILED',
      message: 'secret raw message',
    });
    resetPendingPhotoRecovery();

    function Probe() {
      const picker = usePhotoPicker();
      return <PhotoButtons picker={picker} />;
    }

    await render(<Probe />);
    expect(await screen.findByText(en.errors.pickerFailed)).toBeTruthy();
    expect(screen.queryByText('secret raw message')).toBeNull();
  });

  it('starts analysis once when Analyse is pressed twice', async () => {
    useAuthStore.getState().setSession({ user: { id: 'user-1' } } as never);
    useAuthStore.getState().setProfile({ id: 'user-1', ai_consent_at: '2020-01-01T00:00:00.000Z' } as Profile);
    useScanSessionStore.getState().setPending({ uri: 'file://leaf.jpg', width: 1000, height: 2000 });

    await render(<PreviewScreen />);
    const button = screen.getByRole('button', { name: en.scan.analyze });
    await act(async () => {
      fireEvent.press(button);
      fireEvent.press(button);
    });

    expect(router.push).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith('/scan/analyzing', { dangerouslySingular: true });
  });

  it('lets Analyse be pressed again after returning from the analysis screen', async () => {
    useAuthStore.getState().setSession({ user: { id: 'user-1' } } as never);
    useAuthStore.getState().setProfile({ id: 'user-1', ai_consent_at: '2020-01-01T00:00:00.000Z' } as Profile);
    useScanSessionStore.getState().setPending({ uri: 'file://leaf.jpg', width: 1000, height: 2000 });

    await render(<PreviewScreen />);
    const button = screen.getByRole('button', { name: en.scan.analyze });
    await act(async () => {
      fireEvent.press(button);
      fireEvent.press(button);
    });
    expect(router.push).toHaveBeenCalledTimes(1);

    await act(async () => {
      (globalThis as { __agriPreviewLeave?: () => void }).__agriPreviewLeave?.();
    });
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: en.scan.analyze }));
    });
    expect(router.push).toHaveBeenCalledTimes(2);
  });

  it('keeps history search above waiting drafts', async () => {
    useAuthStore.getState().setSession({ user: { id: 'user-1' } } as never);
    useOfflineStore.setState({
      queue: [
        {
          id: 'draft-1',
          type: 'scan_upload',
          userId: 'user-1',
          localUri: 'file://draft.jpg',
          createdAt: '2020-01-01T00:00:00.000Z',
        },
      ],
    });
    const view = await render(<HistoryTab />);
    const text = collectText(view.root);
    const searchAt = text.indexOf(en.history.searchLabel);
    const draftsAt = text.indexOf(en.history.draftsTitle);
    expect(searchAt).toBeGreaterThan(-1);
    expect(draftsAt).toBeGreaterThan(searchAt);
  });

  it('sends an empty history to the Scan tab', async () => {
    await render(<HistoryTab />);
    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: en.history.scanNow }));
    });
    expect(router.navigate).toHaveBeenCalledWith('/(tabs)/scan');
    expect(router.push).not.toHaveBeenCalledWith('/scan/capture');
  });

  it('keeps Android back on the analysing screen and leaves only through Cancel', async () => {
    jest.mocked(analyzePlantFromImage).mockImplementation(
      (_params, options) =>
        new Promise((_resolve, reject) => {
          options?.signal?.addEventListener('abort', () => {
            reject(new ScanCancelledError());
          });
        }),
    );
    useAuthStore.setState({ user: { id: 'user-1' } } as never);
    useScanSessionStore.getState().setPending({ uri: 'file://leaf.jpg', width: 1200, height: 1600 });

    await render(<AnalyzingScreen />);
    expect(screen.getByRole('button', { name: en.common.cancel })).toBeTruthy();
    expect(backHandlers.length).toBeGreaterThan(0);
    expect(backHandlers[backHandlers.length - 1]!()).toBe(true);
    expect(router.back).not.toHaveBeenCalled();

    await act(async () => {
      fireEvent.press(screen.getByRole('button', { name: en.common.cancel }));
    });
    await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1));
  });
});
