import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  cacheKeys,
  clearLegacyScanCache,
  clearUserCache,
  readCache,
  withOfflineFallback,
  writeCache,
} from '@/src/services/cache';

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('offline cache', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('returns fresh data and stores it', async () => {
    const result = await withOfflineFallback('k', async () => ['fresh']);
    expect(result).toEqual({ value: ['fresh'], fromCache: false, savedAt: null });
    await flush();
    expect((await readCache<string[]>('k'))?.value).toEqual(['fresh']);
  });

  it('falls back to the stored copy when loading fails', async () => {
    await writeCache('k', ['saved']);
    const result = await withOfflineFallback<string[]>('k', async () => {
      throw new Error('Network request failed');
    });
    expect(result.value).toEqual(['saved']);
    expect(result.fromCache).toBe(true);
    expect(typeof result.savedAt).toBe('string');
    expect(Number.isNaN(Date.parse(result.savedAt ?? ''))).toBe(false);
  });

  it('passes the original error on when there is no stored copy', async () => {
    const failure = new Error('Network request failed');
    await expect(
      withOfflineFallback('empty', async () => {
        throw failure;
      }),
    ).rejects.toBe(failure);
  });

  it('ignores damaged entries', async () => {
    await AsyncStorage.setItem('k', 'not json');
    expect(await readCache('k')).toBeNull();
    await AsyncStorage.setItem('k', JSON.stringify({ value: 1 }));
    expect(await readCache('k')).toBeNull();
  });

  it('removes old full-row caches while keeping scan summaries', async () => {
    const legacyKey = '@agrivision/cache/user/user-a/recent-scans';
    const summaryKey = cacheKeys.recentScans('user-a');
    await writeCache(legacyKey, [{ user_notes: 'private' }]);
    await writeCache(summaryKey, [{ id: 1 }]);
    await clearLegacyScanCache();
    expect(await readCache(legacyKey)).toBeNull();
    expect((await readCache(summaryKey))?.value).toEqual([{ id: 1 }]);
  });

  it('skips a delayed cache write after the account is no longer active', async () => {
    const key = cacheKeys.recentScans('user-a');
    let active = true;
    const result = withOfflineFallback(key, async () => {
      active = false;
      return [{ id: 1 }];
    }, () => active);
    await result;
    await flush();
    expect(await readCache(key)).toBeNull();
  });

  it('removes user data on sign-out but keeps the public disease library', async () => {
    await writeCache(cacheKeys.recentScans('user-a'), [{ id: 1 }]);
    await writeCache(cacheKeys.recentScans('user-b'), [{ id: 2 }]);
    await writeCache(cacheKeys.diseases, [{ id: 'd' }]);

    await clearUserCache();

    expect(await readCache(cacheKeys.recentScans('user-a'))).toBeNull();
    expect(await readCache(cacheKeys.recentScans('user-b'))).toBeNull();
    expect((await readCache(cacheKeys.diseases))?.value).toEqual([{ id: 'd' }]);
  });
});
