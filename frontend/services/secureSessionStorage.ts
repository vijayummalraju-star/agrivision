/**
 * Storage adapter for the Supabase auth session.
 *
 * The session JSON is larger than the ~2 KB that the device keystore reliably
 * accepts per item, so it is split into chunks. The chunk count lives under the
 * main key; chunks live under `${key}.${index}`.
 *
 * On the Node web renderer, expo-secure-store's native module is an empty
 * object, so `getValueWithKeyAsync` is missing and `getItemAsync` throws.
 * That runtime is treated as an empty session. When `isAvailableAsync` resolves
 * true, reads and writes still go to the real store.
 */
export type KeyValueStore = {
  getItemAsync: (key: string) => Promise<string | null>;
  setItemAsync: (key: string, value: string) => Promise<void>;
  deleteItemAsync: (key: string) => Promise<void>;
  /** expo-secure-store: false when this runtime has no native implementation. */
  isAvailableAsync?: () => Promise<boolean>;
};

const MISSING_NATIVE_METHOD = /ValueWithKey(?:Async|Sync)? is not a function/;

const EMPTY_STORE: KeyValueStore = {
  async getItemAsync() {
    return null;
  },
  async setItemAsync() {
    return undefined;
  },
  async deleteItemAsync() {
    return undefined;
  },
};

function isMissingNativeStoreError(error: unknown): boolean {
  return error instanceof TypeError && MISSING_NATIVE_METHOD.test(error.message);
}

/**
 * Uses the device store when SecureStore is implemented. A missing native
 * module becomes an empty session: reads return null and writes do nothing.
 */
function guardStore(store: KeyValueStore): KeyValueStore {
  let decided: KeyValueStore | undefined;
  let deciding: Promise<KeyValueStore> | undefined;

  const decide = (): Promise<KeyValueStore> => {
    if (decided) return Promise.resolve(decided);
    if (!deciding) {
      deciding = (async () => {
        try {
          if (typeof store.isAvailableAsync === 'function') {
            const available = await store.isAvailableAsync();
            decided = available ? store : EMPTY_STORE;
          } else {
            decided = store;
          }
          return decided;
        } catch (error) {
          deciding = undefined;
          if (!isMissingNativeStoreError(error)) throw error;
          decided = EMPTY_STORE;
          return decided;
        }
      })();
    }
    return deciding;
  };

  return {
    async getItemAsync(key) {
      const active = await decide();
      if (active !== store) return active.getItemAsync(key);
      try {
        return await store.getItemAsync(key);
      } catch (error) {
        if (!isMissingNativeStoreError(error)) throw error;
        decided = EMPTY_STORE;
        return null;
      }
    },
    async setItemAsync(key, value) {
      const active = await decide();
      if (active !== store) return active.setItemAsync(key, value);
      try {
        await store.setItemAsync(key, value);
      } catch (error) {
        if (!isMissingNativeStoreError(error)) throw error;
        decided = EMPTY_STORE;
      }
    },
    async deleteItemAsync(key) {
      const active = await decide();
      if (active !== store) return active.deleteItemAsync(key);
      try {
        await store.deleteItemAsync(key);
      } catch (error) {
        if (!isMissingNativeStoreError(error)) throw error;
        decided = EMPTY_STORE;
      }
    },
  };
}

export const CHUNK_SIZE = 1800;
const COUNT_PREFIX = 'chunks:';

function chunkKey(key: string, index: number): string {
  return `${key}.${index}`;
}

async function readCount(store: KeyValueStore, key: string): Promise<number> {
  const head = await store.getItemAsync(key);
  if (!head?.startsWith(COUNT_PREFIX)) return 0;
  const count = Number(head.slice(COUNT_PREFIX.length));
  return Number.isInteger(count) && count > 0 ? count : 0;
}

export function createChunkedStorage(store: KeyValueStore) {
  const safe = guardStore(store);
  return {
    async getItem(key: string): Promise<string | null> {
      const head = await safe.getItemAsync(key);
      if (head === null) return null;
      // Value written before chunking was introduced.
      if (!head.startsWith(COUNT_PREFIX)) return head;

      const count = await readCount(safe, key);
      const parts: string[] = [];
      for (let i = 0; i < count; i++) {
        const part = await safe.getItemAsync(chunkKey(key, i));
        if (part === null) return null;
        parts.push(part);
      }
      return parts.join('');
    },

    async setItem(key: string, value: string): Promise<void> {
      const previous = await readCount(safe, key);
      const count = Math.max(1, Math.ceil(value.length / CHUNK_SIZE));
      for (let i = 0; i < count; i++) {
        await safe.setItemAsync(chunkKey(key, i), value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE));
      }
      await safe.setItemAsync(key, `${COUNT_PREFIX}${count}`);
      for (let i = count; i < previous; i++) {
        await safe.deleteItemAsync(chunkKey(key, i));
      }
    },

    async removeItem(key: string): Promise<void> {
      const count = await readCount(safe, key);
      for (let i = 0; i < count; i++) {
        await safe.deleteItemAsync(chunkKey(key, i));
      }
      await safe.deleteItemAsync(key);
    },
  };
}
