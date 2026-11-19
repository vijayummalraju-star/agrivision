import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Small read-through cache for showing the last known data while offline.
 * Only non-sensitive data belongs here: the public disease library, and short
 * scan summaries that are removed on sign-out (keys under USER_PREFIX).
 */
const PREFIX = '@agrivision/cache/';
export const USER_PREFIX = `${PREFIX}user/`;

type Entry<T> = { savedAt: string; value: T };

export const cacheKeys = {
  diseases: `${PREFIX}diseases`,
  recentScans: (userId: string) => `${USER_PREFIX}${userId}/recent-scans`,
};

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
export async function clearUserCache(): Promise<void> {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const userKeys = keys.filter((key) => key.startsWith(USER_PREFIX));
    if (userKeys.length > 0) await AsyncStorage.multiRemove(userKeys);
  } catch {
    // Best effort.
  }
}

/**
 * Runs `load`; on success stores the result, on failure falls back to the last
 * stored result. `fromCache` tells the screen to show an "offline copy" note.
 */
export async function withOfflineFallback<T>(
  key: string,
  load: () => Promise<T>,
): Promise<{ value: T; fromCache: boolean; savedAt: string | null }> {
  try {
    const value = await load();
    void writeCache(key, value);
    return { value, fromCache: false, savedAt: null };
  } catch (error) {
    const cached = await readCache<T>(key);
    if (cached) return { value: cached.value, fromCache: true, savedAt: cached.savedAt };
    throw error;
  }
}
