import AsyncStorage from '@react-native-async-storage/async-storage';
import { APP_CONFIG } from '@/src/constants/config';

export type OfflineQueueItem = {
  id: string;
  type: 'scan_upload';
  localUri: string;
  mimeType?: string;
  plantId?: string;
  userNotes?: string;
  createdAt: string;
};

async function readQueue(): Promise<OfflineQueueItem[]> {
  const raw = await AsyncStorage.getItem(APP_CONFIG.offlineQueueKey);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as OfflineQueueItem[];
  } catch {
    return [];
  }
}

async function writeQueue(items: OfflineQueueItem[]): Promise<void> {
  await AsyncStorage.setItem(APP_CONFIG.offlineQueueKey, JSON.stringify(items));
}

export async function enqueueOfflineScan(
  item: Omit<OfflineQueueItem, 'id' | 'createdAt' | 'type'>,
): Promise<OfflineQueueItem> {
  const queue = await readQueue();
  const entry: OfflineQueueItem = {
    id: `offline_${Date.now()}`,
    type: 'scan_upload',
    createdAt: new Date().toISOString(),
    ...item,
  };
  queue.push(entry);
  await writeQueue(queue);
  return entry;
}

export async function getOfflineQueue(): Promise<OfflineQueueItem[]> {
  return readQueue();
}

export async function removeOfflineItem(id: string): Promise<void> {
  const queue = await readQueue();
  await writeQueue(queue.filter((q) => q.id !== id));
}

export async function clearOfflineQueue(): Promise<void> {
  await AsyncStorage.removeItem(APP_CONFIG.offlineQueueKey);
}