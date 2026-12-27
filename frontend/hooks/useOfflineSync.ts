import { useEffect, useRef, useState } from 'react';
import { APP_CONFIG } from '@/src/constants/config';
import { useLocale } from '@/src/hooks/useLocale';
import { useNetwork } from '@/src/hooks/useNetwork';
import { deleteLocalImage, localImageExists } from '@/src/services/image';
import {
  draftPhotoUris,
  getOfflineQueue,
  markOfflineSyncError,
  removeOfflineItem,
  setOfflineStoragePath,
} from '@/src/services/offline';
import { classifyOfflineScanError } from '@/src/services/offlineSyncPolicy';
import { errorMessageKey } from '@/src/utils/errors';
import { queryClient } from '@/src/services/queryClient';
import { analyzePlantFromImage } from '@/src/services/scans';
import { hasScanConsent } from '@/src/services/scanConsent';
import { EdgeFunctionError } from '@/src/services/functionErrors';
import { useAuthStore } from '@/src/store/authStore';
import { useOfflineStore } from '@/src/store/offlineStore';
import { getCurrentScanOwner, isCurrentScanOwner } from '@/src/store/scanSessionStore';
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
  const profileConsent = useAuthStore((s) => s.profile?.ai_consent_at);
  const queueLength = useOfflineStore((s) => s.queue.length);
  const [retryNonce, setRetryNonce] = useState(0);
  const running = useRef(false);
  const worker = useRef<AbortController | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      worker.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (userId) void useOfflineStore.getState().refreshQueue(userId);
    else useOfflineStore.getState().reset();
  }, [userId]);

  useEffect(() => {
    // Demo mode never uploads, so drafts are kept until real mode is used.
    if (!enabled || !isConnected || !userId || !profileConsent || queueLength === 0) return;
    if (APP_CONFIG.demoMode || running.current) return;

    const owner = getCurrentScanOwner();
    if (!owner || owner.userId !== userId) return;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const sync = async () => {
      running.current = true;
      let retryLater = false;
      let retryDelay: number = APP_CONFIG.offlineRetryMs;
      const noteDailyLimit = (error: unknown) => {
        if (error instanceof EdgeFunctionError && error.code === 'DAILY_LIMIT_REACHED') {
          retryDelay = APP_CONFIG.offlineDailyLimitRetryMs;
        }
      };
      const abort = new AbortController();
      worker.current = abort;
      const isCurrent = () => !abort.signal.aborted && isCurrentScanOwner(owner) && hasScanConsent(userId);
      const unsubscribe = useAuthStore.subscribe(() => {
        if (!isCurrent()) abort.abort();
      });
      const offline = useOfflineStore.getState();
      offline.setSyncing(true);
      let uploaded = 0;
      try {
        const queue = await getOfflineQueue(userId);
        const finish = async (item: (typeof queue)[number]) => {
          await removeOfflineItem(item.id, userId);
          draftPhotoUris(item).forEach((uri) => deleteLocalImage(uri));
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
              // An extra photo whose file is gone does not hold back the others.
              extraPhotos: item.extraPhotos?.filter((photo) => localImageExists(photo.uri)),
              extraPaths: item.extraPaths,
            },
            {
              signal: abort.signal,
              isCurrent,
              onUploaded: async (storagePath, extraPaths) => {
                if (!isCurrent()) return;
                item.storagePath = storagePath ?? undefined;
                item.extraPaths = extraPaths;
                await setOfflineStoragePath(item.id, storagePath, extraPaths);
              },
            },
          );

        for (const item of queue) {
          if (!isCurrent()) break;
          if (item.syncError) continue;

          if (!localImageExists(item.localUri)) {
            await finish(item);
            continue;
          }
          try {
            await send(item, item.plantId);
            uploaded += 1;
            await finish(item);
          } catch (error) {
            if (!isCurrent()) break;
            if (error instanceof EdgeFunctionError && error.code === 'CONSENT_REQUIRED') {
              const { profile } = useAuthStore.getState();
              if (profile?.id === userId) useAuthStore.getState().setProfile({ ...profile, ai_consent_at: null });
              break;
            }
            const decision = classifyOfflineScanError(error, Boolean(item.plantId));
            if (decision === 'retry-without-plant') {
              if (!isCurrent()) break;
              try {
                await send(item, undefined);
                uploaded += 1;
                await finish(item);
              } catch (again) {
                if (!isCurrent()) break;
                const second = classifyOfflineScanError(again, false);
                if (second === 'drop') {
                  uploaded += 1;
                  await finish(item);
                } else if (second === 'stop-retrying') {
                  await hold(item.id, again);
                } else {
                  noteDailyLimit(again);
                  retryLater = true;
                  break;
                }
              }
              continue;
            }
            if (decision === 'drop') {
              // The photo reached the server and a failed scan exists; it can be
              // retried from History, so the draft is no longer needed.
              uploaded += 1;
              await finish(item);
              continue;
            }
            if (decision === 'stop-retrying') {
              await hold(item.id, error);
              continue;
            }
            // Network, rate limit, or a temporary server problem: try again later.
            // Stop this pass so the rest of the queue is not sent into the same failure.
            noteDailyLimit(error);
            retryLater = true;
            break;
          }
        }
      } catch {
        // The queue could not be read; try again on the next connection change.
      } finally {
        unsubscribe();
        if (worker.current === abort) worker.current = null;
        if (uploaded > 0) void queryClient.invalidateQueries({ queryKey: scanKeys.all });
        if (useAuthStore.getState().user?.id === userId) {
          await offline.refreshQueue(userId).catch(() => undefined);
        }
        offline.setSyncing(false);
        running.current = false;
        if (mounted.current && abort.signal.aborted &&
            hasScanConsent(useAuthStore.getState().user?.id)) {
          setRetryNonce((nonce) => nonce + 1);
        }
        if (mounted.current && retryLater && !abort.signal.aborted) {
          // A connection that stays up does not change the effect inputs, so
          // without this timer a rate limit or a dropped request waits forever.
          retryTimer = setTimeout(() => {
            retryTimer = null;
            if (mounted.current) setRetryNonce((nonce) => nonce + 1);
          }, retryDelay);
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
  }, [enabled, isConnected, userId, profileConsent, locale, queueLength === 0, retryNonce]);
}
