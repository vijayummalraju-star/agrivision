import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createPlant, deletePlant, getPlant, listPlants, updatePlant } from '@/src/services/plants';
import type { PlantInput } from '@/src/schemas/plant';
import { scanKeys } from '@/src/hooks/useScans';
import { useAuthStore } from '@/src/store/authStore';

export const plantKeys = {
  all: ['plants'] as const,
  list: (userId: string | undefined) => ['plants', 'list', userId] as const,
  detail: (plantId: string | undefined) => ['plants', 'detail', plantId] as const,
};

export function usePlants() {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: plantKeys.list(userId),
    queryFn: () => listPlants(userId!),
    enabled: Boolean(userId),
  });
}

export function usePlant(plantId?: string) {
  return useQuery({
    queryKey: plantKeys.detail(plantId),
    queryFn: () => getPlant(plantId!),
    enabled: Boolean(plantId),
  });
}

export function useCreatePlant() {
  const userId = useAuthStore((s) => s.user?.id);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: PlantInput) => {
      if (!userId) throw new Error('errors.sessionExpired');
      return createPlant(userId, input);
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: plantKeys.all }),
  });
}

export function useUpdatePlant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: PlantInput }) => updatePlant(id, input),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: plantKeys.all }),
  });
}

export function useDeletePlant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deletePlant(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: plantKeys.all });
      // Scans keep existing but lose their link to the plant.
      void queryClient.invalidateQueries({ queryKey: scanKeys.all });
    },
  });
}
