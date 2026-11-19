import {
  CHUNK_SIZE,
  createChunkedStorage,
  type KeyValueStore,
} from '@/src/services/secureSessionStorage';

function memoryStore() {
  const data = new Map<string, string>();
  const store: KeyValueStore = {
    getItemAsync: async (key) => data.get(key) ?? null,
    setItemAsync: async (key, value) => {
      data.set(key, value);
    },
    deleteItemAsync: async (key) => {
      data.delete(key);
    },
  };
  return { data, store };
}

const KEY = 'session';

describe('chunked secure storage', () => {
  it('returns null when nothing is stored', async () => {
    const { store } = memoryStore();
    expect(await createChunkedStorage(store).getItem(KEY)).toBeNull();
  });

  it('round-trips a short value', async () => {
    const { store } = memoryStore();
    const storage = createChunkedStorage(store);
    await storage.setItem(KEY, 'short');
    expect(await storage.getItem(KEY)).toBe('short');
  });

  it('splits a long value so that no stored item exceeds the chunk size', async () => {
    const { data, store } = memoryStore();
    const storage = createChunkedStorage(store);
    const value = 'abcdefghij'.repeat(CHUNK_SIZE / 5); // two full chunks
    await storage.setItem(KEY, value + 'tail');

    expect(await storage.getItem(KEY)).toBe(value + 'tail');
    expect(data.get(KEY)).toBe('chunks:3');
    for (const stored of data.values()) {
      expect(stored.length).toBeLessThanOrEqual(CHUNK_SIZE);
    }
  });

  it('removes left-over chunks when a shorter value replaces a longer one', async () => {
    const { data, store } = memoryStore();
    const storage = createChunkedStorage(store);
    await storage.setItem(KEY, 'x'.repeat(CHUNK_SIZE * 3));
    await storage.setItem(KEY, 'y'.repeat(10));

    expect(await storage.getItem(KEY)).toBe('y'.repeat(10));
    expect([...data.keys()].sort()).toEqual([KEY, `${KEY}.0`]);
  });

  it('removes every chunk on removeItem', async () => {
    const { data, store } = memoryStore();
    const storage = createChunkedStorage(store);
    await storage.setItem(KEY, 'x'.repeat(CHUNK_SIZE * 2 + 1));
    await storage.removeItem(KEY);

    expect(data.size).toBe(0);
    expect(await storage.getItem(KEY)).toBeNull();
  });

  it('reads a value that was stored before chunking existed', async () => {
    const { data, store } = memoryStore();
    data.set(KEY, '{"legacy":true}');
    expect(await createChunkedStorage(store).getItem(KEY)).toBe('{"legacy":true}');
  });

  it('returns null rather than a damaged value when a chunk is missing', async () => {
    const { data, store } = memoryStore();
    const storage = createChunkedStorage(store);
    await storage.setItem(KEY, 'x'.repeat(CHUNK_SIZE * 2));
    data.delete(`${KEY}.1`);
    expect(await storage.getItem(KEY)).toBeNull();
  });

  it('keeps different keys apart', async () => {
    const { store } = memoryStore();
    const storage = createChunkedStorage(store);
    await storage.setItem('a', 'one');
    await storage.setItem('b', 'two');
    await storage.removeItem('a');
    expect(await storage.getItem('b')).toBe('two');
  });

  it('does not throw and yields no session when getValueWithKeyAsync is missing', async () => {
    const native: { getValueWithKeyAsync?: (key: string) => Promise<string | null> } = {};
    const missing = (method: string) =>
      new TypeError(`ExpoSecureStore.default.${method} is not a function`);
    const store: KeyValueStore = {
      isAvailableAsync: async () => typeof native.getValueWithKeyAsync === 'function',
      getItemAsync: async (key) => {
        const read = native.getValueWithKeyAsync;
        if (typeof read !== 'function') throw missing('getValueWithKeyAsync');
        return read(key);
      },
      setItemAsync: async () => {
        throw missing('setValueWithKeyAsync');
      },
      deleteItemAsync: async () => {
        throw missing('deleteValueWithKeyAsync');
      },
    };

    const storage = createChunkedStorage(store);
    await expect(storage.getItem(KEY)).resolves.toBeNull();
    await expect(storage.setItem(KEY, '{"access_token":"session"}')).resolves.toBeUndefined();
    await expect(storage.removeItem(KEY)).resolves.toBeUndefined();
    await expect(storage.getItem(KEY)).resolves.toBeNull();
  });

  it('does not throw when the native method is missing and availability was not reported', async () => {
    const store: KeyValueStore = {
      getItemAsync: async () => {
        throw new TypeError('ExpoSecureStore.default.getValueWithKeyAsync is not a function');
      },
      setItemAsync: async () => {
        throw new TypeError('ExpoSecureStore.default.setValueWithKeyAsync is not a function');
      },
      deleteItemAsync: async () => {
        throw new TypeError('ExpoSecureStore.default.deleteValueWithKeyAsync is not a function');
      },
    };

    const storage = createChunkedStorage(store);
    await expect(storage.getItem(KEY)).resolves.toBeNull();
    await expect(storage.setItem(KEY, 'session')).resolves.toBeUndefined();
    await expect(storage.removeItem(KEY)).resolves.toBeUndefined();
  });

  it('keeps using SecureStore when the native module is available', async () => {
    const { store } = memoryStore();
    store.isAvailableAsync = async () => true;
    const storage = createChunkedStorage(store);
    await storage.setItem(KEY, 'kept-on-device');
    expect(await storage.getItem(KEY)).toBe('kept-on-device');
  });

  it('rethrows storage failures that are not a missing native method', async () => {
    const store: KeyValueStore = {
      isAvailableAsync: async () => true,
      getItemAsync: async () => {
        throw new Error('User canceled the authentication');
      },
      setItemAsync: async () => undefined,
      deleteItemAsync: async () => undefined,
    };
    await expect(createChunkedStorage(store).getItem(KEY)).rejects.toThrow(
      'User canceled the authentication',
    );
  });
});
