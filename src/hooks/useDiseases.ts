import { useQuery } from '@tanstack/react-query';
import { getDisease, listDiseases } from '@/src/services/diseases';

export function useDiseases(search?: string) {
  return useQuery({
    queryKey: ['diseases', search ?? ''],
    queryFn: () => listDiseases(search),
  });
}

export function useDisease(id?: string) {
  return useQuery({
    queryKey: ['disease', id],
    queryFn: () => getDisease(id!),
    enabled: Boolean(id),
  });
}