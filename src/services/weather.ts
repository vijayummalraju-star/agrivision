import { z } from 'zod';
import type { LocaleCode } from '@/src/store/settingsStore';

/**
 * Forecasts from Open-Meteo (https://open-meteo.com). No key and no phone
 * location: the user picks a town, and only its rounded position is sent.
 * The free service is for non-commercial use; see docs/deployment-checklist.md.
 */
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
export const OPEN_METEO_URL = 'https://open-meteo.com/';

const TIMEOUT_MS = 15_000;

export const weatherPlaceSchema = z.object({
  name: z.string().min(1).max(200),
  region: z.string().max(200),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});
export type WeatherPlace = z.infer<typeof weatherPlaceSchema>;

export type WeatherDay = {
  /** Calendar day at the place, YYYY-MM-DD. */
  date: string;
  minC: number | null;
  maxC: number | null;
  rainMm: number | null;
  humidity: number | null;
};

const geocodingSchema = z.object({
  // Left out by the service when nothing matches.
  results: z
    .array(
      z.object({
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        admin1: z.string().nullish(),
        country: z.string().nullish(),
      }),
    )
    .optional(),
});

const values = z.array(z.number().nullable()).optional();
const forecastSchema = z.object({
  daily: z.object({
    time: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).min(1),
    temperature_2m_max: values,
    temperature_2m_min: values,
    precipitation_sum: values,
    relative_humidity_2m_mean: values,
  }),
});

async function getJson(url: string, signal?: AbortSignal): Promise<unknown> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  signal?.addEventListener('abort', abort);
  const timeout = setTimeout(abort, TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error('errors.weatherUnavailable');
    return await response.json();
  } catch {
    throw new Error('errors.weatherUnavailable');
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', abort);
  }
}

/** About one kilometre, which is enough for a forecast. */
const roundCoordinate = (value: number) => Math.round(value * 100) / 100;

export async function searchPlaces(name: string, locale: LocaleCode): Promise<WeatherPlace[]> {
  const query = `name=${encodeURIComponent(name.trim())}&count=8&language=${locale}&format=json`;
  const parsed = geocodingSchema.safeParse(await getJson(`${GEOCODING_URL}?${query}`));
  if (!parsed.success) throw new Error('errors.weatherUnavailable');
  return (parsed.data.results ?? []).map((item) => ({
    name: item.name,
    region: [item.admin1, item.country].filter(Boolean).join(', '),
    latitude: roundCoordinate(item.latitude),
    longitude: roundCoordinate(item.longitude),
  }));
}

export async function fetchForecast(place: WeatherPlace, signal?: AbortSignal): Promise<WeatherDay[]> {
  const query = [
    `latitude=${place.latitude}`,
    `longitude=${place.longitude}`,
    'daily=temperature_2m_max,temperature_2m_min,precipitation_sum,relative_humidity_2m_mean',
    'timezone=auto',
    'forecast_days=7',
  ].join('&');
  const parsed = forecastSchema.safeParse(await getJson(`${FORECAST_URL}?${query}`, signal));
  if (!parsed.success) throw new Error('errors.weatherUnavailable');
  const { daily } = parsed.data;
  return daily.time.map((date, index) => ({
    date,
    minC: daily.temperature_2m_min?.[index] ?? null,
    maxC: daily.temperature_2m_max?.[index] ?? null,
    rainMm: daily.precipitation_sum?.[index] ?? null,
    humidity: daily.relative_humidity_2m_mean?.[index] ?? null,
  }));
}

export type WeatherTipKey = 'humid' | 'heavyRain' | 'rain' | 'heat' | 'dry' | 'cold';
export type WeatherTip = { key: WeatherTipKey; date: string };

/**
 * General rules of thumb, not a disease forecast: each says which conditions
 * are expected and what is worth checking. The limits are rounded judgements
 * made for this app and have not been calibrated for any crop or region.
 */
export function weatherTips(days: WeatherDay[]): WeatherTip[] {
  const tips: WeatherTip[] = [];
  const add = (key: WeatherTipKey, day: WeatherDay | undefined) => {
    if (day) tips.push({ key, date: day.date });
  };
  const mild = (day: WeatherDay) =>
    day.minC !== null && day.maxC !== null && day.minC >= 10 && day.maxC <= 32;
  const rain = (day: WeatherDay) => day.rainMm ?? 0;

  const heavy = days.find((day) => rain(day) >= 50);
  add('heavyRain', heavy);
  add('humid', days.find((day) => mild(day) && (day.humidity ?? 0) >= 85));
  add('heat', days.find((day) => (day.maxC ?? 0) >= 40));
  add('cold', days.find((day) => day.minC !== null && day.minC <= 4));
  if (!heavy) add('rain', days.slice(0, 2).find((day) => rain(day) >= 5));

  const complete = days.length >= 5 && days.every((day) => day.rainMm !== null && day.maxC !== null);
  if (complete && days.reduce((sum, day) => sum + rain(day), 0) < 2) {
    add('dry', days.find((day) => day.maxC! >= 35));
  }
  return tips;
}
