import { router } from 'expo-router';
import { useScanSessionStore } from '@/src/store/scanSessionStore';

/**
 * Shows the Scan tab and drops any stacked capture screen.
 * "Scan another" and the history empty state must not push `/scan/capture`,
 * because that route sits on top of the Scan tab and duplicates it.
 * Plant-linked scans still open `/scan/capture` with a plant id.
 */
export function openScanTab(): void {
  useScanSessionStore.getState().clear();
  if (router.canDismiss()) router.dismissAll();
  router.navigate('/(tabs)/scan');
}
