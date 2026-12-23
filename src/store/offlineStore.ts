import { create } from 'zustand';
import { deleteLocalImage } from '@/src/services/image';
import { draftPhotoUris, getOfflineQueue, removeOfflineItem, type OfflineQueueItem } from '@/src/services/offline';

import { useAuthStore } from '@/src/store/authStore';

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

let queueRevision = 0;

export const useOfflineStore = create<OfflineState>((set, get) => ({
  queue: [],
  syncing: false,
  refreshQueue: async (userId) => {
    if (useAuthStore.getState().user?.id !== userId) return;
    const revision = ++queueRevision;
    const queue = await getOfflineQueue(userId);
    if (revision === queueRevision && useAuthStore.getState().user?.id === userId) {
      set({ queue });
    }
  },
  removeItem: async (item) => {
    if (useAuthStore.getState().user?.id !== item.userId) return;
    const owned = get().queue.find((draft) => draft.id === item.id && draft.userId === item.userId);
    if (!owned) return;
    await removeOfflineItem(owned.id, owned.userId);
    draftPhotoUris(owned).forEach((uri) => deleteLocalImage(uri));
    await get().refreshQueue(owned.userId);
  },
  setSyncing: (syncing) => set({ syncing }),
  reset: () => {
    queueRevision++;
    set({ queue: [], syncing: false });
  },
}));
