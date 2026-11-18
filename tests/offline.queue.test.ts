import {
  clearOfflineQueue,
  enqueueOfflineScan,
  getOfflineQueue,
  removeOfflineItem,
} from '@/src/services/offline';

describe('offline scan queue', () => {
  beforeEach(async () => {
    await clearOfflineQueue();
  });

  it('enqueues and lists scan uploads', async () => {
    await enqueueOfflineScan({
      localUri: 'file:///tmp/leaf.jpg',
      mimeType: 'image/jpeg',
    });
    const queue = await getOfflineQueue();
    expect(queue).toHaveLength(1);
    expect(queue[0].type).toBe('scan_upload');
    expect(queue[0].localUri).toContain('leaf.jpg');
  });

  it('removes items by id', async () => {
    const item = await enqueueOfflineScan({ localUri: 'file:///a.jpg' });
    await removeOfflineItem(item.id);
    expect(await getOfflineQueue()).toHaveLength(0);
  });
});
