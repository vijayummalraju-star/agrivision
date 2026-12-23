import { supabase } from '@/src/services/supabase';
import { cacheKeys, withOfflineFallback } from '@/src/services/cache';
import { isCropKey, CROPS, type CropKey } from '@/src/constants/crops';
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

const TRANSLATED_LOCALES = ['te', 'hi'] as const;
const TRANSLATED_FIELDS = ['common_name', 'symptoms', 'management_cultural', 'prevention'] as const;
type DiseaseText = Partial<Record<(typeof TRANSLATED_FIELDS)[number], string>>;

/** Reads the `translations` JSON defensively; anything malformed is ignored. */
function readTranslation(disease: Disease, locale: LocaleCode): DiseaseText | null {
  const all = disease.translations;
  if (typeof all !== 'object' || all === null) return null;
  const entry = (all as Record<string, unknown>)[locale];
  if (typeof entry !== 'object' || entry === null) return null;
  const text: DiseaseText = {};
  for (const field of TRANSLATED_FIELDS) {
    const value = (entry as Record<string, unknown>)[field];
    if (typeof value === 'string' && value.trim()) text[field] = value;
  }
  return text.common_name && text.symptoms ? text : null;
}

/**
 * The entry in the app language, where a translation exists. Chemical control
 * always stays in English until the translations have been reviewed.
 */
export function localizeDisease(
  disease: Disease,
  locale: LocaleCode,
): { disease: Disease; translated: boolean } {
  const text = locale === 'en' ? null : readTranslation(disease, locale);
  return text ? { disease: { ...disease, ...text }, translated: true } : { disease, translated: false };
}

/** Lower case, punctuation as spaces, one spelling of chilli; padded for whole-word search. */
function normalizeName(value: string): string {
  const words = value
    .toLowerCase()
    .replace(/[\s!-/:-@[-`{-~\u0964\u2010-\u2015]+/g, ' ')
    .replace(/\bchill?i(?:es)?\b/g, 'chili')
    .trim();
  return words ? ` ${words} ` : '';
}

/** The crop named in a text such as "Tomato (Solanum lycopersicum)". */
export function cropInText(value: string | null | undefined): CropKey | null {
  const text = normalizeName(value ?? '');
  return CROPS.find((crop) => text.includes(normalizeName(crop.en)))?.key ?? null;
}

/**
 * Library entries whose name appears in the name of a possible issue. This only
 * finds related reading: the issue text comes from the AI, and a shared name
 * does not confirm anything about the plant.
 */
export function findRelatedDiseases(
  issueName: string,
  diseases: Disease[],
  crop: string | null,
  limit = 2,
): Disease[] {
  const issue = normalizeName(issueName);
  if (!issue) return [];
  const cropKey = isCropKey(crop) ? crop : null;

  const found = diseases.flatMap((disease) => {
    if (cropKey && !disease.crops_affected.includes(cropKey)) return [];
    const names = [
      disease.common_name,
      ...TRANSLATED_LOCALES.map((locale) => readTranslation(disease, locale)?.common_name),
      // "Powdery mildew" is enough for "Powdery mildew of mango" on a mango plant.
      cropKey ? disease.common_name.replace(/ (?:of|on) .+$/i, '') : null,
      disease.scientific_name,
    ].flatMap((name) => (name ? [normalizeName(name.replace(/\([^)]*\)/g, ''))] : []));
    const length = Math.max(0, ...names.filter((name) => name && issue.includes(name)).map((name) => name.length));
    return length ? [{ disease, length }] : [];
  });

  found.sort(
    (a, b) =>
      b.length - a.length ||
      a.disease.crops_affected.length - b.disease.crops_affected.length ||
      a.disease.common_name.localeCompare(b.disease.common_name),
  );
  // One entry per organism: "Late blight" and "Late blight of potato" are the same.
  const seen = new Set<string>();
  return found
    .filter(({ disease }) => {
      const key = disease.scientific_name ?? disease.common_name;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, limit)
    .map(({ disease }) => disease);
}

export function filterDiseases(
  diseases: Disease[],
  options: { search?: string; crop?: string | null; category?: string | null },
): Disease[] {
  const term = options.search?.trim().toLowerCase() ?? '';
  const crop = options.crop?.toLowerCase() ?? null;

  return diseases.filter((disease) => {
    if (options.category && disease.category !== options.category) return false;
    if (crop && !disease.crops_affected.some((c) => c.toLowerCase() === crop)) return false;
    if (!term) return true;
    return (
      disease.common_name.toLowerCase().includes(term) ||
      (disease.scientific_name ?? '').toLowerCase().includes(term) ||
      disease.symptoms.toLowerCase().includes(term) ||
      TRANSLATED_LOCALES.some((locale) => {
        const text = readTranslation(disease, locale);
        return [text?.common_name, text?.symptoms].some((value) => value?.toLowerCase().includes(term));
      }) ||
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
