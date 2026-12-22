import { supabase } from '@/src/services/supabase';
import { cacheKeys, withOfflineFallback } from '@/src/services/cache';
import { localizeDisease } from '@/src/i18n/diseaseText';
import type { LocaleCode } from '@/src/store/settingsStore';
import type { Disease, DiseaseSource } from '@/src/types/database';

export type DiseaseLibrary = { diseases: Disease[]; fromCache: boolean; savedAt: string | null };

/**
 * The library is small and public to signed-in users, so the whole reviewed
 * set is loaded once, cached on the device, and searched locally. That keeps
 * it usable without a connection.
 */
export async function loadDiseaseLibrary(): Promise<DiseaseLibrary> {
  const result = await withOfflineFallback<Disease[]>(cacheKeys.diseases, async () => {
    const { data, error } = await supabase
      .from('diseases')
      .select('*')
      .eq('verified', true)
      .order('common_name', { ascending: true })
      .limit(500);
    if (error) throw error;
    return data ?? [];
  });
  return { diseases: result.value, fromCache: result.fromCache, savedAt: result.savedAt };
}

export function filterDiseases(
  diseases: Disease[],
  options: { search?: string; crop?: string | null; category?: string | null; locale?: LocaleCode },
): Disease[] {
  const term = options.search?.trim().toLowerCase() ?? '';
  const crop = options.crop?.toLowerCase() ?? null;

  return diseases.filter((disease) => {
    if (options.category && disease.category !== options.category) return false;
    if (crop && !disease.crops_affected.some((c) => c.toLowerCase() === crop)) return false;
    if (!term) return true;
    // English names keep working when the app is in another language.
    const local = localizeDisease(disease, options.locale ?? 'en');
    return (
      local.common_name.toLowerCase().includes(term) ||
      local.symptoms.toLowerCase().includes(term) ||
      disease.common_name.toLowerCase().includes(term) ||
      (disease.scientific_name ?? '').toLowerCase().includes(term) ||
      disease.symptoms.toLowerCase().includes(term) ||
      disease.crops_affected.some((c) => c.toLowerCase().includes(term))
    );
  });
}

/** Reads the `sources` JSON defensively; anything malformed is ignored. */
export function parseDiseaseSources(sources: unknown): DiseaseSource[] {
  if (!Array.isArray(sources)) return [];
  return sources.flatMap((item) => {
    if (typeof item !== 'object' || item === null) return [];
    const { authority, note } = item as { authority?: unknown; note?: unknown };
    if (typeof authority !== 'string' || !authority.trim()) return [];
    return [{ authority, note: typeof note === 'string' ? note : undefined }];
  });
}
