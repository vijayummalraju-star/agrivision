import { useEffect, useRef } from 'react';
import { useNetwork } from '@/src/hooks/useNetwork';
import { useAuthStore } from '@/src/store/authStore';
import { useOfflineStore } from '@/src/store/offlineStore';
import { analyzePlantFromImage } from '@/src/services/scans';
import { getOfflineQueue, removeOfflineItem } from '@/src/services/offline';

/**
 * When connectivity returns, replay queued offline scan uploads one at a time.
 */
export function useOfflineSync(enabled = true) {
  const { isConnected } = useNetwork();
  const userId = useAuthStore((s) => s.user?.id);
  const setSyncing = useOfflineStore((s) => s.setSyncing);
  const refreshQueue = useOfflineStore((s) => s.refreshQueue);
  const running = useRef(false);

  useEffect(() => {
    void refreshQueue();
  }, [refreshQueue]);

  useEffect(() => {
    if (!enabled || !isConnected || !userId || running.current) return;

    let cancelled = false;

    const sync = async () => {
      running.current = true;
      setSyncing(true);
      try {
        const queue = await getOfflineQueue();
        for (const item of queue) {
          if (cancelled || item.type !== 'scan_upload') continue;
          try {
            await analyzePlantFromImage({
              userId,
              localUri: item.localUri,
              mimeType: item.mimeType,
              plantId: item.plantId,
              userNotes: item.userNotes,
            });
            await removeOfflineItem(item.id);
          } catch {
            // Keep item for a later attempt; stop this pass to avoid hammering.
            break;
          }
        }
        await refreshQueue();
      } finally {
        setSyncing(false);
        running.current = false;
      }
    };

    void sync();

    return () => {
      cancelled = true;
    };
  }, [enabled, isConnected, userId, refreshQueue, setSyncing]);
}
