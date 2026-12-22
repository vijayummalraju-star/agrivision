import hi from '@/src/i18n/diseases/hi.json';
import te from '@/src/i18n/diseases/te.json';
import type { LocaleCode } from '@/src/store/settingsStore';
import type { Disease } from '@/src/types/database';

type DiseaseText = Pick<
  Disease,
  'common_name' | 'symptoms' | 'management_cultural' | 'management_chemical' | 'prevention'
>;

const TEXT: Partial<Record<LocaleCode, Record<string, DiseaseText>>> = { te, hi };

/** Entries are matched by English name. One without a translation stays in English. */
export function localizeDisease(disease: Disease, locale: LocaleCode): Disease {
  const text = TEXT[locale]?.[disease.common_name.toLowerCase()];
  return text ? { ...disease, ...text } : disease;
}
