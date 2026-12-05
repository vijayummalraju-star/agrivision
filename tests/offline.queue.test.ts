import AsyncStorage from '@react-native-async-storage/async-storage';
import { APP_CONFIG } from '@/src/constants/config';
import {
  asDraftErrorKey,
  clearOfflineQueue,
  enqueueOfflineScan,
  getOfflineQueue,
  markOfflineSyncError,
  MAX_OFFLINE_ITEMS,
  removeOfflineItem,
} from '@/src/services/offline';

const USER_A = 'user-a';
const USER_B = 'user-b';

describe('offline scan queue', () => {
  beforeEach(async () => {
    await clearOfflineQueue();
  });

  it('enqueues and lists scan uploads for their owner', async () => {
    await enqueueOfflineScan({
      userId: USER_A,
      localUri: 'file:///tmp/leaf.jpg',
      mimeType: 'image/jpeg',
      cropType: 'tomato',
      userNotes: 'spots',
    });
    const queue = await getOfflineQueue(USER_A);
    expect(queue).toHaveLength(1);
    expect(queue[0]).toMatchObject({
      type: 'scan_upload',
      userId: USER_A,
      localUri: 'file:///tmp/leaf.jpg',
      cropType: 'tomato',
      userNotes: 'spots',
    });
  });

  it('never returns another user drafts', async () => {
    await enqueueOfflineScan({ userId: USER_A, localUri: 'file:///a.jpg' });
    await enqueueOfflineScan({ userId: USER_B, localUri: 'file:///b.jpg' });
    expect((await getOfflineQueue(USER_A)).map((item) => item.localUri)).toEqual(['file:///a.jpg']);
    expect((await getOfflineQueue(USER_B)).map((item) => item.localUri)).toEqual(['file:///b.jpg']);
  });

  it('records a translated reason and ignores anything that is not an i18n key', async () => {
    const item = await enqueueOfflineScan({ userId: USER_A, localUri: 'file:///a.jpg' });
    await markOfflineSyncError(item.id, 'errors.promptRejected');
    expect((await getOfflineQueue(USER_A))[0]?.syncError).toBe('errors.promptRejected');
    await markOfflineSyncError(item.id, 'raw server text');
    expect((await getOfflineQueue(USER_A))[0]?.syncError).toBe('errors.scanFailed');
    expect(asDraftErrorKey('errors.imageType')).toBe('errors.imageType');
    expect(asDraftErrorKey('delete from scans')).toBeNull();
  });

  it('removes items by id', async () => {
    const item = await enqueueOfflineScan({ userId: USER_A, localUri: 'file:///a.jpg' });
    await removeOfflineItem(item.id, item.userId);
    expect(await getOfflineQueue(USER_A)).toHaveLength(0);
  });

  it('limits the number of drafts per user', async () => {
    for (let i = 0; i < MAX_OFFLINE_ITEMS; i++) {
      await enqueueOfflineScan({ userId: USER_A, localUri: `file:///${i}.jpg` });
    }
    await expect(enqueueOfflineScan({ userId: USER_A, localUri: 'file:///extra.jpg' })).rejects.toThrow(
      'OFFLINE_QUEUE_FULL',
    );
    // Another user on the same phone still has room.
    await expect(enqueueOfflineScan({ userId: USER_B, localUri: 'file:///b.jpg' })).resolves.toBeDefined();
  });

  it('drops drafts saved without an owner and survives damaged storage', async () => {
    await AsyncStorage.setItem(
      APP_CONFIG.offlineQueueKey,
      JSON.stringify([{ id: 'old', type: 'scan_upload', localUri: 'file:///old.jpg' }]),
    );
    expect(await getOfflineQueue(USER_A)).toEqual([]);
    await AsyncStorage.setItem(APP_CONFIG.offlineQueueKey, 'not json');
    expect(await getOfflineQueue(USER_A)).toEqual([]);
  });

  it('clears every draft', async () => {
    await enqueueOfflineScan({ userId: USER_A, localUri: 'file:///a.jpg' });
    await clearOfflineQueue();
    expect(await getOfflineQueue(USER_A)).toEqual([]);
  });
});
