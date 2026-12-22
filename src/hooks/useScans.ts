import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { APP_CONFIG } from '@/src/constants/config';
import { useLocale } from '@/src/hooks/useLocale';
import { cacheKeys, withOfflineFallback } from '@/src/services/cache';
import {
  countScans,
  deleteScan,
  getScan,
  getScanResult,
  listRecentScanSummaries,
  listScansPage,
  retryScan,
  sanitizeSearchTerm,
  type ScanFilter,
} from '@/src/services/scans';
import { getSignedImageUrl } from '@/src/services/storage';
import { useAuthStore } from '@/src/store/authStore';
import type { Scan } from '@/src/types/database';
import { isScanRunning } from '@/src/utils/scanStatus';

export const scanKeys = {
  all: ['scans'] as const,
  list: (userId: string | undefined, search: string, filter: ScanFilter, plantId?: string) =>
    ['scans', 'list', userId, search, filter, plantId ?? null] as const,
  recent: (userId: string | undefined) => ['scans', 'recent', userId] as const,
  count: (userId: string | undefined) => ['scans', 'count', userId] as const,
  detail: (scanId: string | undefined) => ['scans', 'detail', scanId] as const,
  result: (scanId: string | undefined) => ['scans', 'result', scanId] as const,
  image: (storagePath: string | undefined) => ['scans', 'image', storagePath] as const,
};

/** Paged scan history, newest first, with optional search, filter and plant. */
export function useScanHistory(options: { search?: string; filter?: ScanFilter; plantId?: string } = {}) {
  const userId = useAuthStore((s) => s.user?.id);
  const search = sanitizeSearchTerm(options.search ?? '');
  const filter = options.filter ?? 'all';
  const pageSize = APP_CONFIG.historyPageSize;

  return useInfiniteQuery({
    queryKey: scanKeys.list(userId, search, filter, options.plantId),
    enabled: Boolean(userId),
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      listScansPage({
        userId: userId!,
        page: pageParam,
        pageSize,
        search,
        filter,
        plantId: options.plantId,
      }),
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length < pageSize ? undefined : allPages.length,
  });
}

/** The latest scans for Home. Falls back to the copy saved on this device. */
export function useRecentScans(limit = 3) {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: scanKeys.recent(userId),
    enabled: Boolean(userId),
    queryFn: async ({ signal }) => {
      const result = await withOfflineFallback(
        cacheKeys.recentScans(userId!),
        () => listRecentScanSummaries(userId!, limit),
        () => !signal.aborted && useAuthStore.getState().user?.id === userId,
      );
      return { scans: result.value, fromCache: result.fromCache };
    },
  });
}

export function useScanCount() {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: scanKeys.count(userId),
    enabled: Boolean(userId),
    queryFn: () => countScans(userId!),
  });
}

/** How often an unfinished scan is checked while its screen is open. */
const POLL_MS = 5000;

export function useScan(scanId?: string) {
  return useQuery({
    queryKey: scanKeys.detail(scanId),
    queryFn: () => getScan(scanId!),
    enabled: Boolean(scanId),
    refetchInterval: ({ state }) =>
      state.data?.status !== 'completed' && isScanRunning(state.data, Date.now()) ? POLL_MS : false,
  });
}

/** `running` keeps checking until the result of an unfinished scan is saved. */
export function useScanResult(scanId?: string, running = false) {
  return useQuery({
    queryKey: scanKeys.result(scanId),
    queryFn: () => getScanResult(scanId!),
    enabled: Boolean(scanId),
    refetchInterval: ({ state }) => (running && !state.data ? POLL_MS : false),
  });
}

/** Short-lived link to a private scan photo; null when the photo is gone. */
export function useScanImageUrl(storagePath?: string | null) {
  const validForMs = APP_CONFIG.signedUrlSeconds * 1000;
  return useQuery({
    queryKey: scanKeys.image(storagePath ?? undefined),
    queryFn: () => getSignedImageUrl(storagePath!),
    enabled: Boolean(storagePath),
    // Ask for a new link shortly before the old one expires.
    staleTime: validForMs * 0.8,
    gcTime: validForMs,
  });
}

export function useDeleteScan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (scanId: string) => deleteScan(scanId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: scanKeys.all }),
  });
}

/** Runs the analysis again for a failed scan. */
export function useRetryScan() {
  const queryClient = useQueryClient();
  const locale = useLocale();
  return useMutation({
    mutationFn: (scan: Scan) => retryScan(scan, locale),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: scanKeys.all }),
  });
}
