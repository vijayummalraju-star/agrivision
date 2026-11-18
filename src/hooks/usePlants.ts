import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createPlant, deletePlant, getPlant, listPlants, updatePlant } from '@/src/services/plants';
import type { PlantInput } from '@/src/schemas/plant';
import { useAuthStore } from '@/src/store/authStore';

export function usePlants() {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: ['plants', userId],
    queryFn: () => listPlants(userId!),
    enabled: Boolean(userId),
  });
}

export function usePlant(plantId?: string) {
  return useQuery({
    queryKey: ['plant', plantId],
    queryFn: () => getPlant(plantId!),
    enabled: Boolean(plantId),
  });
}

export function useCreatePlant() {
  const userId = useAuthStore((s) => s.user?.id);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: PlantInput) => {
      if (!userId) throw new Error('Sign in to add plants');
      return createPlant(userId, input);
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['plants'] }),
  });
}

export function useUpdatePlant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: PlantInput }) => updatePlant(id, input),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: ['plants'] });
      void queryClient.invalidateQueries({ queryKey: ['plant', vars.id] });
    },
  });
}

export function useDeletePlant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deletePlant(id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['plants'] }),
  });
}