import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale } from '@/src/hooks/useLocale';
import { cacheKeys, readCache, withOfflineFallback, writeCache } from '@/src/services/cache';
import { fetchForecast, searchPlaces, weatherPlaceSchema, type WeatherPlace } from '@/src/services/weather';
import { useAuthStore } from '@/src/store/authStore';

const weatherKeys = {
  place: (userId: string | undefined) => ['weather', 'place', userId] as const,
  forecast: (userId: string | undefined, place: WeatherPlace | null | undefined) =>
    ['weather', 'forecast', userId, place?.latitude ?? null, place?.longitude ?? null] as const,
};

/** The town chosen on this phone; null until the user picks one. */
export function useWeatherPlace() {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: weatherKeys.place(userId),
    enabled: Boolean(userId),
    networkMode: 'always',
    queryFn: async () => {
      const saved = await readCache<unknown>(cacheKeys.weatherPlace(userId!));
      const parsed = weatherPlaceSchema.safeParse(saved?.value);
      return parsed.success ? parsed.data : null;
    },
  });
}

export function useSetWeatherPlace() {
  const userId = useAuthStore((s) => s.user?.id);
  const queryClient = useQueryClient();
  return async (place: WeatherPlace | null) => {
    if (!userId) return;
    queryClient.setQueryData(weatherKeys.place(userId), place);
    await writeCache(cacheKeys.weatherPlace(userId), place);
  };
}

export function useForecast(place: WeatherPlace | null | undefined) {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: weatherKeys.forecast(userId, place),
    enabled: Boolean(userId && place),
    staleTime: 60 * 60 * 1000,
    queryFn: async ({ signal }) => {
      const key = `${cacheKeys.weather(userId!)}/${place!.latitude},${place!.longitude}`;
      const result = await withOfflineFallback(
        key,
        () => fetchForecast(place!, signal),
        () => !signal.aborted && useAuthStore.getState().user?.id === userId,
      );
      return { days: result.value, fromCache: result.fromCache, savedAt: result.savedAt };
    },
  });
}

export function usePlaceSearch() {
  const locale = useLocale();
  return useMutation({ mutationFn: (name: string) => searchPlaces(name, locale) });
}
