import { APP_CONFIG } from '@/src/constants/config';
import type { Scan } from '@/src/types/database';

/** True when a scan has no result yet but the server may still be working on it. */
export function isScanRunning(scan: Scan | null | undefined, now: number): boolean {
  if (!scan || scan.status === 'failed' || scan.status === 'deleted') return false;
  return now - Date.parse(scan.updated_at) < APP_CONFIG.scanStaleMs;
}
