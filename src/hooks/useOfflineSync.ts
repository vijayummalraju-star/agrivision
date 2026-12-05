import { useEffect, useRef, useState } from 'react';
import { APP_CONFIG } from '@/src/constants/config';
import { useLocale } from '@/src/hooks/useLocale';
import { useNetwork } from '@/src/hooks/useNetwork';
import { deleteLocalImage, localImageExists } from '@/src/services/image';
import {
  getOfflineQueue,
  markOfflineSyncError,
  removeOfflineItem,
  setOfflineStoragePath,
} from '@/src/services/offline';
import { classifyOfflineScanError } from '@/src/services/offlineSyncPolicy';
import { errorMessageKey } from '@/src/utils/errors';
import { queryClient } from '@/src/services/queryClient';
import { analyzePlantFromImage } from '@/src/services/scans';
import { useAuthStore } from '@/src/store/authStore';
import { useOfflineStore } from '@/src/store/offlineStore';
import { cropEnglishName } from '@/src/constants/crops';
import { scanKeys } from '@/src/hooks/useScans';

/**
 * Sends the signed-in user's offline drafts, one at a time, when a connection
 * is available. A draft is removed once it was analysed or when its photo
 * file is already gone. A draft that cannot be sent again stays listed with
 * a reason and does not block the others.
 */
export function useOfflineSync(enabled = true) {
  const { isConnected } = useNetwork();
  const locale = useLocale();
  const userId = useAuthStore((s) => s.user?.id);
  const queueLength = useOfflineStore((s) => s.queue.length);
  const [retryNonce, setRetryNonce] = useState(0);
  const running = useRef(false);
  const retryLater = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (userId) void useOfflineStore.getState().refreshQueue(userId);
    else useOfflineStore.getState().reset();
  }, [userId]);

  useEffect(() => {
    // Demo mode never uploads, so drafts are kept until real mode is used.
    if (!enabled || !isConnected || !userId || queueLength === 0) return;
    if (APP_CONFIG.demoMode || running.current) return;

    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const sync = async () => {
      running.current = true;
      retryLater.current = false;
      const offline = useOfflineStore.getState();
      offline.setSyncing(true);
      let uploaded = 0;
      try {
        const queue = await getOfflineQueue(userId);
        const finish = async (itemId: string, localUri: string) => {
          await removeOfflineItem(itemId, userId);
          deleteLocalImage(localUri);
        };
        const hold = async (itemId: string, error: unknown) => {
          await markOfflineSyncError(itemId, errorMessageKey(error, 'errors.scanFailed'));
        };
        const send = (item: (typeof queue)[number], plantId: string | undefined) =>
          analyzePlantFromImage(
            {
              userId,
              localUri: item.localUri,
              mimeType: item.mimeType,
              width: item.width,
              height: item.height,
              plantId,
              userNotes: item.userNotes,
              cropType: cropEnglishName(item.cropType) ?? item.cropType,
              locale,
              storagePath: item.storagePath,
            },
            {
              onUploaded: async (storagePath) => {
                item.storagePath = storagePath ?? undefined;
                await setOfflineStoragePath(item.id, storagePath);
              },
            },
          );

        for (const item of queue) {
          if (useAuthStore.getState().user?.id !== userId) break;
          if (item.syncError) continue;

          if (!localImageExists(item.localUri)) {
            await removeOfflineItem(item.id, userId);
            continue;
          }
          try {
            await send(item, item.plantId);
            uploaded += 1;
            await finish(item.id, item.localUri);
          } catch (error) {
            const decision = classifyOfflineScanError(error, Boolean(item.plantId));
            if (decision === 'retry-without-plant') {
              if (useAuthStore.getState().user?.id !== userId) break;
              try {
                await send(item, undefined);
                uploaded += 1;
                await finish(item.id, item.localUri);
              } catch (again) {
                const second = classifyOfflineScanError(again, false);
                if (second === 'drop') {
                  uploaded += 1;
                  await finish(item.id, item.localUri);
                } else if (second === 'stop-retrying') {
                  await hold(item.id, again);
                } else {
                  retryLater.current = true;
                  break;
                }
              }
              continue;
            }
            if (decision === 'drop') {
              // The photo reached the server and a failed scan exists; it can be
              // retried from History, so the draft is no longer needed.
              uploaded += 1;
              await finish(item.id, item.localUri);
              continue;
            }
            if (decision === 'stop-retrying') {
              await hold(item.id, error);
              continue;
            }
            // Network, rate limit, or a temporary server problem: try again later.
            // Stop this pass so the rest of the queue is not sent into the same failure.
            retryLater.current = true;
            break;
          }
        }
      } catch {
        // The queue could not be read; try again on the next connection change.
      } finally {
        if (uploaded > 0) void queryClient.invalidateQueries({ queryKey: scanKeys.all });
        if (useAuthStore.getState().user?.id === userId) {
          await offline.refreshQueue(userId).catch(() => undefined);
        }
        offline.setSyncing(false);
        running.current = false;
        if (mounted.current && retryLater.current) {
          // A connection that stays up does not change the effect inputs, so
          // without this timer a rate limit or a dropped request waits forever.
          retryTimer = setTimeout(() => {
            retryTimer = null;
            if (mounted.current) setRetryNonce((nonce) => nonce + 1);
          }, APP_CONFIG.offlineRetryMs);
        }
      }
    };

    void sync();
    return () => {
      if (retryTimer) {
        clearTimeout(retryTimer);
        retryTimer = null;
      }
    };
    // queueLength is read only to start a pass when the first draft appears.
    // retryNonce starts the next pass after a temporary failure.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, isConnected, userId, locale, queueLength === 0, retryNonce]);
}
