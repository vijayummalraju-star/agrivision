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

  it('sends the first upload path again after a dropped connection', async () => {
    await enqueueOfflineScan({ userId: USER_ID, localUri: 'file:///leaf.jpg' });
    jest.mocked(analyzePlantFromImage).mockImplementationOnce(async (_params, options) => {
      await options?.onUploaded?.('user-offline/1_scan.jpg');
      throw new Error('Network request failed');
    });

    await renderHook(() => useOfflineSync(true));
    await act(async () => {
      await jest.advanceTimersByTimeAsync(0);
    });
    await waitFor(() => {
      expect(analyzePlantFromImage).toHaveBeenCalledTimes(1);
    });
    expect(jest.mocked(analyzePlantFromImage).mock.calls[0][0].storagePath).toBeUndefined();

    await act(async () => {
      await jest.advanceTimersByTimeAsync(APP_CONFIG.offlineRetryMs);
    });
    await waitFor(() => {
      expect(analyzePlantFromImage).toHaveBeenCalledTimes(2);
    });
    expect(jest.mocked(analyzePlantFromImage).mock.calls[1][0].storagePath).toBe('user-offline/1_scan.jpg');
  });
});
