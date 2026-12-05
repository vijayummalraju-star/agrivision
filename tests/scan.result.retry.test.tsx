import { fireEvent, render, screen } from '@testing-library/react-native';
import i18n from '@/src/i18n';
import en from '@/src/i18n/locales/en.json';
import ScanResultScreen from '@/app/scan/result/[id]';
import { useAuthStore } from '@/src/store/authStore';
import { useScanSessionStore } from '@/src/store/scanSessionStore';

const FAILED_SCAN = {
  id: 'scan-b',
  user_id: 'user-1',
  storage_path: 'user-1/b.jpg',
  status: 'failed',
  error_message: 'AI_TIMEOUT',
  created_at: '2026-11-18T10:00:00Z',
};

jest.mock('@/src/components/scan/ImagePreview', () => ({ ImagePreview: () => null }));

jest.mock('@/src/components/ui/Screen', () => {
  const React = require('react');
  const { ScrollView } = require('react-native');
  return { Screen: ({ children }: { children: React.ReactNode }) => React.createElement(ScrollView, null, children) };
});

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => ({ id: 'scan-b' }),
}));

jest.mock('@/src/hooks/useScans', () => ({
  useScan: () => ({ data: FAILED_SCAN, isLoading: false, isError: false }),
  useScanResult: () => ({ data: null, isLoading: false, isError: false }),
  useScanImageUrl: () => ({ data: 'https://signed/b.jpg', isLoading: false }),
  useDeleteScan: () => ({ mutate: jest.fn(), isPending: false }),
  useRetryScan: () => ({
    isPending: false,
    isError: false,
    // Behaves like TanStack Query: per-call callbacks run on success.
    mutate: (_scan: unknown, options?: { onSuccess?: (result: unknown) => void }) =>
      options?.onSuccess?.({ scanId: 'scan-b', analysis: {}, isDemo: false }),
  }),
}));

describe('scan result retry', () => {
  it('does not show the last local photo after retrying a History scan', async () => {
    await i18n.changeLanguage('en');
    useAuthStore.getState().setSession({ user: { id: 'user-1' } } as never);
    useScanSessionStore.getState().setPending({ uri: 'file:///plant-a.jpg' });

    await render(<ScanResultScreen />);
    await fireEvent.press(screen.getByText(en.result.retry));

    // A session result for this id would make the screen show plant A's photo.
    expect(useScanSessionStore.getState().lastResult).toBeNull();
  });
});
