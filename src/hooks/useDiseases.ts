import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocale } from '@/src/hooks/useLocale';
import { filterDiseases, loadDiseaseLibrary } from '@/src/services/diseases';

export const diseaseKeys = { library: ['diseases', 'library'] as const };

/**
 * The whole reviewed library. It is saved on the device after the first load,
 * so `data.fromCache` is true when the offline copy is being shown.
 */
export function useDiseaseLibrary() {
  return useQuery({
    queryKey: diseaseKeys.library,
    queryFn: loadDiseaseLibrary,
    staleTime: 60 * 60 * 1000,
  });
}

/** Library filtered on the device by search text, crop and category. */
export function useDiseases(filters: { search?: string; crop?: string | null; category?: string | null }) {
  const library = useDiseaseLibrary();
  const { search, crop, category } = filters;
  const locale = useLocale();
  const all = library.data?.diseases;

  const diseases = useMemo(
    () => (all ? filterDiseases(all, { search, crop, category, locale }) : []),
    [all, search, crop, category, locale],
  );

  return { ...library, diseases };
}

export function useDisease(id?: string) {
  const library = useDiseaseLibrary();
  const disease = useMemo(
    () => library.data?.diseases.find((item) => item.id === id) ?? null,
    [library.data, id],
  );
  return { ...library, disease };
}
