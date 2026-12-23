import AsyncStorage from '@react-native-async-storage/async-storage';
import { APP_CONFIG } from '@/src/constants/config';
import { clearOrphanDraftPhotos } from '@/src/services/image';
import type { LocalPhoto } from '@/src/services/scans';

/** A scan the user asked for while offline. It is sent when a connection returns. */
export type OfflineQueueItem = {
  id: string;
  type: 'scan_upload';
  /** Owner of the draft. Drafts are never uploaded under another account. */
  userId: string;
  localUri: string;
  mimeType?: string;
  width?: number;
  height?: number;
  plantId?: string;
  userNotes?: string;
  cropType?: string;
  createdAt: string;
  /** Storage path of an earlier upload of this draft, sent again so no second scan is made. */
  storagePath?: string;
  /** More photos of the same plant, also copied into app storage. */
  extraPhotos?: LocalPhoto[];
  /** Storage paths of the extra photos from that same upload. */
  extraPaths?: string[];
  /** i18n key set when this draft cannot be sent again as it is. */
  syncError?: string;
};

/** Every photo file that belongs to a draft. */
export function draftPhotoUris(item: OfflineQueueItem): string[] {
  return [item.localUri, ...(item.extraPhotos ?? []).map((photo) => photo.uri)];
}

export const MAX_OFFLINE_ITEMS = 10;

async function readQueue(): Promise<OfflineQueueItem[]> {
  const raw = await AsyncStorage.getItem(APP_CONFIG.offlineQueueKey);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Drafts saved before ownership was recorded cannot be attributed; drop them.
    return parsed.filter(
      (item): item is OfflineQueueItem =>
        typeof item === 'object' && item !== null && typeof (item as OfflineQueueItem).userId === 'string',
    );
  } catch {
    return [];
  }
}

async function writeQueue(items: OfflineQueueItem[]): Promise<void> {
  await AsyncStorage.setItem(APP_CONFIG.offlineQueueKey, JSON.stringify(items));
}

let queueWrite = Promise.resolve();

function updateQueue<T>(operation: () => Promise<T>): Promise<T> {
  const result = queueWrite.then(operation);
  queueWrite = result.then(() => undefined, () => undefined);
  return result;
}

export function clearLegacyDraftPhotos(): Promise<void> {
  return updateQueue(async () => {
    const queue = await readQueue();
    clearOrphanDraftPhotos(new Set(queue.flatMap(draftPhotoUris)));
  });
}

export function enqueueOfflineScan(
  item: Omit<OfflineQueueItem, 'id' | 'createdAt' | 'type'>,
  canPersist?: () => boolean,
): Promise<OfflineQueueItem> {
  return updateQueue(async () => {
    const queue = await readQueue();
    if (canPersist && !canPersist()) throw new Error('errors.sessionExpired');
    const mine = queue.filter((q) => q.userId === item.userId);
    if (mine.length >= MAX_OFFLINE_ITEMS) {
      throw new Error('OFFLINE_QUEUE_FULL');
    }
    const entry: OfflineQueueItem = {
      id: `offline_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      type: 'scan_upload',
      createdAt: new Date().toISOString(),
      ...item,
    };
    queue.push(entry);
    await writeQueue(queue);
    return entry;
  });
}

/** Drafts for one user, oldest first. */
export async function getOfflineQueue(userId: string): Promise<OfflineQueueItem[]> {
  const queue = await readQueue();
  return queue.filter((q) => q.userId === userId);
}

/** Keeps a draft that cannot be sent again, and records a translated reason. */
export async function markOfflineSyncError(id: string, errorKey: string): Promise<void> {
  const key = asDraftErrorKey(errorKey) ?? 'errors.scanFailed';
  await updateQueue(async () => {
    const queue = await readQueue();
    await writeQueue(queue.map((item) => (item.id === id ? { ...item, syncError: key } : item)));
  });
}

export async function setOfflineStoragePath(
  id: string,
  storagePath: string | null,
  extraPaths?: string[],
): Promise<void> {
  await updateQueue(async () => {
    const queue = await readQueue();
    await writeQueue(
      queue.map((item) =>
        item.id === id ? { ...item, storagePath: storagePath ?? undefined, extraPaths } : item,
      ),
    );
  });
}

/** True when `value` is an i18n key this app is allowed to show for a draft. */
export function asDraftErrorKey(value: string | undefined): string | null {
  if (!value) return null;
  return /^(errors|validation)\.[A-Za-z0-9]+$/.test(value) ? value : null;
}

export async function removeOfflineItem(id: string, userId: string): Promise<void> {
  await updateQueue(async () => {
    const queue = await readQueue();
    await writeQueue(queue.filter((q) => q.id !== id || q.userId !== userId));
  });
}

/** Removes the departing account's drafts and returns their photo references. */
export function clearOfflineQueue(userId?: string): Promise<OfflineQueueItem[]> {
  return updateQueue(async () => {
    const queue = await readQueue();
    if (!userId) {
      await AsyncStorage.removeItem(APP_CONFIG.offlineQueueKey);
      return queue;
    }
    await writeQueue(queue.filter((item) => item.userId !== userId));
    return queue.filter((item) => item.userId === userId);
  });
}
