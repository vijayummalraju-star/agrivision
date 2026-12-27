import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Small read-through cache for showing the last known data while offline.
 * Only non-sensitive data belongs here: the public disease library, and data
 * that is removed on sign-out (keys under USER_PREFIX): short scan summaries,
 * the town chosen for weather and its last forecast.
 */
const PREFIX = '@agrivision/cache/';
export const USER_PREFIX = `${PREFIX}user/`;

type Entry<T> = { savedAt: string; value: T };

export const cacheKeys = {
  diseases: `${PREFIX}diseases`,
  weatherPlace: (userId: string) => `${USER_PREFIX}${userId}/weather-place`,
  weather: (userId: string) => `${USER_PREFIX}${userId}/weather`,
  recentScans: (userId: string) => `${USER_PREFIX}${userId}/recent-scan-summaries`,
};

let privateCacheOperation = Promise.resolve();

function queuePrivateCacheOperation(operation: () => Promise<void>): Promise<void> {
  privateCacheOperation = privateCacheOperation.then(operation).catch(() => undefined);
  return privateCacheOperation;
}

export function clearLegacyScanCache(): Promise<void> {
  return queuePrivateCacheOperation(async () => {
    const keys = await AsyncStorage.getAllKeys();
    const legacyKeys = keys.filter((key) => key.startsWith(USER_PREFIX) && key.endsWith('/recent-scans'));
    if (legacyKeys.length) await AsyncStorage.multiRemove(legacyKeys);
  });
}

export async function writeCache<T>(key: string, value: T): Promise<void> {
  try {
    const entry: Entry<T> = { savedAt: new Date().toISOString(), value };
    await AsyncStorage.setItem(key, JSON.stringify(entry));
  } catch {
    // A full or unavailable cache must never break the screen.
  }
}

export async function readCache<T>(key: string): Promise<Entry<T> | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Entry<T>;
    return typeof parsed?.savedAt === 'string' && 'value' in parsed ? parsed : null;
  } catch {
    return null;
  }
}

/** Removes every cached item that belongs to a signed-in user. */
export function clearUserCache(userId?: string | null): Promise<void> {
  const prefix = userId ? `${USER_PREFIX}${userId}/` : USER_PREFIX;
  return queuePrivateCacheOperation(async () => {
    const keys = await AsyncStorage.getAllKeys();
    const userKeys = keys.filter((key) => key.startsWith(prefix));
    if (userKeys.length) await AsyncStorage.multiRemove(userKeys);
  });
}

/**
 * Runs `load`; on success stores the result, on failure falls back to the last
 * stored result. `fromCache` tells the screen to show an "offline copy" note.
 */
export async function withOfflineFallback<T>(
  key: string,
  load: () => Promise<T>,
  canUseCache?: () => boolean,
): Promise<{ value: T; fromCache: boolean; savedAt: string | null }> {
  try {
    const value = await load();
    if (canUseCache) {
      void queuePrivateCacheOperation(async () => {
        if (canUseCache()) await writeCache(key, value);
      });
    } else {
      void writeCache(key, value);
    }
    return { value, fromCache: false, savedAt: null };
  } catch (error) {
    if (canUseCache && !canUseCache()) throw error;
    const cached = await readCache<T>(key);
    if (cached && (!canUseCache || canUseCache())) return { value: cached.value, fromCache: true, savedAt: cached.savedAt };
    throw error;
  }
}
