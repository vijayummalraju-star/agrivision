import { act, renderHook, waitFor } from '@testing-library/react-native';
import { APP_CONFIG } from '@/src/constants/config';
import { useOfflineSync } from '@/src/hooks/useOfflineSync';
import { EdgeFunctionError } from '@/src/services/functionErrors';
import { localImageExists } from '@/src/services/image';
import { clearOfflineQueue, enqueueOfflineScan } from '@/src/services/offline';
import { analyzePlantFromImage } from '@/src/services/scans';
import { useAuthStore } from '@/src/store/authStore';
import { useOfflineStore } from '@/src/store/offlineStore';

jest.mock('expo-network', () => ({
  useNetworkState: () => ({ isConnected: true, isInternetReachable: true }),
}));

jest.mock('@/src/services/image', () => ({
  localImageExists: jest.fn(() => true),
  deleteLocalImage: jest.fn(),
}));

jest.mock('@/src/services/scans', () => ({
  analyzePlantFromImage: jest.fn(),
}));

const USER_ID = 'user-offline';

describe('offline sync retry', () => {
  beforeEach(async () => {
    jest.useFakeTimers();
    await clearOfflineQueue();
    useOfflineStore.getState().reset();
    useAuthStore.getState().reset();
    useAuthStore.getState().setSession({ user: { id: USER_ID } } as never);
    jest.mocked(localImageExists).mockReturnValue(true);
    jest.mocked(analyzePlantFromImage).mockReset();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('sends a rate-limited draft again while the connection stays up', async () => {
    await enqueueOfflineScan({ userId: USER_ID, localUri: 'file:///leaf.jpg' });
    jest.mocked(analyzePlantFromImage).mockRejectedValue(
      new EdgeFunctionError('limited', 'RATE_LIMITED', 429),
    );

    await renderHook(() => useOfflineSync(true));
    await act(async () => {
      await jest.advanceTimersByTimeAsync(0);
    });

    await waitFor(() => {
      expect(analyzePlantFromImage).toHaveBeenCalledTimes(1);
    });

    await act(async () => {
      await jest.advanceTimersByTimeAsync(APP_CONFIG.offlineRetryMs - 1);
    });
    expect(analyzePlantFromImage).toHaveBeenCalledTimes(1);

    await act(async () => {
      await jest.advanceTimersByTimeAsync(1);
    });
    await waitFor(() => {
      expect(analyzePlantFromImage).toHaveBeenCalledTimes(2);
    });
  });
});
