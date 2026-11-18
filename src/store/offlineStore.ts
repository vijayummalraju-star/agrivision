import { create } from 'zustand';
import {
  getOfflineQueue,
  removeOfflineItem,
  type OfflineQueueItem,
} from '@/src/services/offline';

type OfflineState = {
  queue: OfflineQueueItem[];
  syncing: boolean;
  refreshQueue: () => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  setSyncing: (value: boolean) => void;
};

export const useOfflineStore = create<OfflineState>((set) => ({
  queue: [],
  syncing: false,
  refreshQueue: async () => {
    const queue = await getOfflineQueue();
    set({ queue });
  },
  removeItem: async (id) => {
    await removeOfflineItem(id);
    const queue = await getOfflineQueue();
    set({ queue });
  },
  setSyncing: (syncing) => set({ syncing }),
}));