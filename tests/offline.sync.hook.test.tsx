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
    useAuthStore.getState().setProfile({ id: USER_ID, ai_consent_at: '2026-12-05T00:00:00Z' } as never);
    jest.mocked(localImageExists).mockReturnValue(true);
    jest.mocked(analyzePlantFromImage).mockReset();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('waits an hour, not 30 seconds, after the daily limit', async () => {
    await enqueueOfflineScan({ userId: USER_ID, localUri: 'file:///leaf.jpg' });
    jest.mocked(analyzePlantFromImage).mockRejectedValue(new EdgeFunctionError('', 'DAILY_LIMIT_REACHED', 429));
    await renderHook(() => useOfflineSync(true));
    await act(async () => jest.advanceTimersByTimeAsync(APP_CONFIG.offlineRetryMs * 2));
    expect(analyzePlantFromImage).toHaveBeenCalledTimes(1);
    await act(async () => jest.advanceTimersByTimeAsync(APP_CONFIG.offlineDailyLimitRetryMs));
    expect(analyzePlantFromImage).toHaveBeenCalledTimes(2);
  });

  it('does not start a queued upload while consent is missing', async () => {
    await enqueueOfflineScan({ userId: USER_ID, localUri: 'file:///leaf.jpg' });
    useAuthStore.getState().setProfile(null);
    await renderHook(() => useOfflineSync(true));
    await act(async () => jest.advanceTimersByTimeAsync(0));
    expect(analyzePlantFromImage).not.toHaveBeenCalled();
  });

  it('cancels its in-flight task when the account changes', async () => {
    await enqueueOfflineScan({ userId: USER_ID, localUri: 'file:///leaf.jpg' });
    jest.mocked(analyzePlantFromImage).mockImplementationOnce((_params, options) =>
      new Promise((_resolve, reject) => {
        options?.signal?.addEventListener('abort', () => reject(new Error('cancelled')), { once: true });
      }),
    );
    await renderHook(() => useOfflineSync(true));
    await waitFor(() => expect(analyzePlantFromImage).toHaveBeenCalledTimes(1));
    const signal = jest.mocked(analyzePlantFromImage).mock.calls[0][1]?.signal;
    expect(signal?.aborted).toBe(false);
    await act(async () => {
      useAuthStore.getState().setSession({ user: { id: 'other' } } as never);
    });
    expect(signal?.aborted).toBe(true);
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
