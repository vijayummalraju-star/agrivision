import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { analyzePlantFromImage, deleteScan, getScan, getScanResult, listScans } from '@/src/services/scans';
import { useAuthStore } from '@/src/store/authStore';

export function useScans() {
  const userId = useAuthStore((s) => s.user?.id);

  return useQuery({
    queryKey: ['scans', userId],
    queryFn: () => listScans(userId!),
    enabled: Boolean(userId),
  });
}

export function useScan(scanId?: string) {
  return useQuery({
    queryKey: ['scan', scanId],
    queryFn: () => getScan(scanId!),
    enabled: Boolean(scanId),
  });
}

export function useScanResult(scanId?: string) {
  return useQuery({
    queryKey: ['scan-result', scanId],
    queryFn: () => getScanResult(scanId!),
    enabled: Boolean(scanId),
  });
}

export function useAnalyzePlant() {
  const userId = useAuthStore((s) => s.user?.id);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: {
      localUri: string;
      mimeType?: string;
      plantId?: string;
      userNotes?: string;
    }) => {
      if (!userId) throw new Error('Sign in to scan plants');
      return analyzePlantFromImage({ userId, ...params });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['scans'] });
    },
  });
}

export function useDeleteScan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (scanId: string) => deleteScan(scanId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['scans'] }),
  });
}