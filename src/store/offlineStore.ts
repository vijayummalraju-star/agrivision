import { create } from 'zustand';
import { deleteLocalImage } from '@/src/services/image';
import { getOfflineQueue, removeOfflineItem, type OfflineQueueItem } from '@/src/services/offline';

type OfflineState = {
  /** Drafts of the signed-in user that are waiting for a connection. */
  queue: OfflineQueueItem[];
  syncing: boolean;
  refreshQueue: (userId: string) => Promise<void>;
  /** Discards a draft and its saved photo. */
  removeItem: (item: OfflineQueueItem) => Promise<void>;
  setSyncing: (value: boolean) => void;
  reset: () => void;
};

export const useOfflineStore = create<OfflineState>((set) => ({
  queue: [],
  syncing: false,
  refreshQueue: async (userId) => {
    const queue = await getOfflineQueue(userId);
    set({ queue });
  },
  removeItem: async (item) => {
    await removeOfflineItem(item.id);
    deleteLocalImage(item.localUri);
    const queue = await getOfflineQueue(item.userId);
    set({ queue });
  },
  setSyncing: (syncing) => set({ syncing }),
  reset: () => set({ queue: [], syncing: false }),
}));
