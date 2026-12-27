/**
 * Crop categories offered in the scanner, My Plants and the disease library.
 * `key` matches the values stored in diseases.crops_affected; `en` is the name
 * sent to the AI. Display names come from i18n (`crops.<key>`).
 */
export const CROPS = [
  { key: 'rice', en: 'Rice' },
  { key: 'tomato', en: 'Tomato' },
  { key: 'potato', en: 'Potato' },
  { key: 'cotton', en: 'Cotton' },
  { key: 'chili', en: 'Chilli' },
  { key: 'maize', en: 'Maize' },
  { key: 'wheat', en: 'Wheat' },
  { key: 'mango', en: 'Mango' },
  { key: 'banana', en: 'Banana' },
  { key: 'groundnut', en: 'Groundnut' },
  { key: 'sugarcane', en: 'Sugarcane' },
] as const;

export type CropKey = (typeof CROPS)[number]['key'];

export const DISEASE_CATEGORIES = [
  'fungal',
  'oomycete',
  'bacterial',
  'viral',
  'pest',
  'nutrient',
  'environmental',
] as const;

export function cropEnglishName(key: string | null | undefined): string | undefined {
  return CROPS.find((crop) => crop.key === key)?.en;
}

export function isCropKey(value: string | null | undefined): value is CropKey {
  return CROPS.some((crop) => crop.key === value);
}

/** Number of general care tips in i18n (`tips.0` … `tips.N-1`). */
export const TIP_COUNT = 7;

/** One tip per calendar day, the same for everyone on that day. */
export function tipIndexForDate(date: Date = new Date()): number {
  const day = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000,
  );
  return ((day % TIP_COUNT) + TIP_COUNT) % TIP_COUNT;
}
