import type { CropKey } from '@/src/constants/crops';

/** Texts are `calendar.stages.<key>.name` and `.check`. */
export type StageKey =
  | 'establishment'
  | 'vegetative'
  | 'tillering'
  | 'stemExtension'
  | 'grandGrowth'
  | 'panicle'
  | 'flowering'
  | 'fruiting'
  | 'podding'
  | 'grainFilling'
  | 'bolls'
  | 'ripening';

export type CropStage = { key: StageKey; fromDay: number; toDay: number };

type CropCalendar = { countedFrom: 'sowing' | 'transplanting'; stages: CropStage[] };

/**
 * Broad stages, in days after sowing or transplanting. They are typical figures
 * for one common duration class; varieties, seasons and regions differ, and the
 * screen says so.
 *
 * Sources (Tamil Nadu Agricultural University Agritech Portal unless noted):
 * - cotton, groundnut, maize: irrigation management pages (stage tables)
 * - rice: nutrient management table for a 135-day variety
 * - sugarcane: expert system, irrigation management
 * - tomato, chilli: fertigation tables for hybrids and the stated crop duration
 * - wheat: University of Minnesota Extension growth stages and Indian timings
 *   for irrigated wheat; the boundaries between stages are rounded
 *
 * Potato, mango and banana have no entry: no source with usable day ranges was
 * found for potato, and the other two do not follow one planting season.
 */
const CALENDARS: Partial<Record<CropKey, CropCalendar>> = {
  rice: {
    countedFrom: 'sowing',
    stages: [
      { key: 'establishment', fromDay: 0, toDay: 34 },
      { key: 'tillering', fromDay: 35, toDay: 69 },
      { key: 'panicle', fromDay: 70, toDay: 99 },
      { key: 'grainFilling', fromDay: 100, toDay: 135 },
    ],
  },
  wheat: {
    countedFrom: 'sowing',
    stages: [
      { key: 'establishment', fromDay: 0, toDay: 20 },
      { key: 'tillering', fromDay: 21, toDay: 45 },
      { key: 'stemExtension', fromDay: 46, toDay: 79 },
      { key: 'flowering', fromDay: 80, toDay: 95 },
      { key: 'grainFilling', fromDay: 96, toDay: 125 },
    ],
  },
  maize: {
    countedFrom: 'sowing',
    stages: [
      { key: 'establishment', fromDay: 0, toDay: 14 },
      { key: 'vegetative', fromDay: 15, toDay: 39 },
      { key: 'flowering', fromDay: 40, toDay: 65 },
      { key: 'grainFilling', fromDay: 66, toDay: 95 },
    ],
  },
  cotton: {
    countedFrom: 'sowing',
    stages: [
      { key: 'establishment', fromDay: 0, toDay: 15 },
      { key: 'vegetative', fromDay: 16, toDay: 44 },
      { key: 'flowering', fromDay: 45, toDay: 100 },
      { key: 'bolls', fromDay: 101, toDay: 165 },
    ],
  },
  groundnut: {
    countedFrom: 'sowing',
    stages: [
      { key: 'vegetative', fromDay: 0, toDay: 25 },
      { key: 'flowering', fromDay: 26, toDay: 60 },
      { key: 'podding', fromDay: 61, toDay: 105 },
    ],
  },
  sugarcane: {
    countedFrom: 'sowing',
    stages: [
      { key: 'establishment', fromDay: 0, toDay: 44 },
      { key: 'tillering', fromDay: 45, toDay: 119 },
      { key: 'grandGrowth', fromDay: 120, toDay: 269 },
      { key: 'ripening', fromDay: 270, toDay: 360 },
    ],
  },
  tomato: {
    countedFrom: 'transplanting',
    stages: [
      { key: 'establishment', fromDay: 0, toDay: 10 },
      { key: 'flowering', fromDay: 11, toDay: 40 },
      { key: 'fruiting', fromDay: 41, toDay: 115 },
    ],
  },
  chili: {
    countedFrom: 'transplanting',
    stages: [
      { key: 'establishment', fromDay: 0, toDay: 10 },
      { key: 'flowering', fromDay: 11, toDay: 70 },
      { key: 'fruiting', fromDay: 71, toDay: 165 },
    ],
  },
};

export function cropCalendar(crop: CropKey | null): CropCalendar | null {
  return crop ? (CALENDARS[crop] ?? null) : null;
}

/** Whole days from a planting date (YYYY-MM-DD) to the calendar day of `now`. */
export function daysSincePlanting(plantingDate: string, now: Date = new Date()): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(plantingDate);
  if (!match) return null;
  const planted = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((today - planted) / 86_400_000);
}

export function stageForDay(stages: CropStage[], day: number): CropStage | null {
  return stages.find((stage) => day >= stage.fromDay && day <= stage.toDay) ?? null;
}
