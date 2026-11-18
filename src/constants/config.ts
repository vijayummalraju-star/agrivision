export const APP_CONFIG = {
  name: 'AgriVision AI',
  tagline: 'Scan. Detect. Protect.',
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
  demoMode: process.env.EXPO_PUBLIC_DEMO_MODE === 'true',
  storageBucket: 'plant-images',
  maxImageBytes: 12 * 1024 * 1024,
  maxImageDimension: 2048,
  compressedQuality: 0.82,
  allowedMimeTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'] as const,
  offlineQueueKey: '@agrivision/offline_queue',
  onboardingKey: '@agrivision/onboarding_done',
} as const;

export function assertSupabaseConfigured(): void {
  if (!APP_CONFIG.supabaseUrl || !APP_CONFIG.supabaseAnonKey) {
    if (__DEV__) {
      console.warn(
        '[AgriVision] Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY. Copy .env.example to .env.',
      );
    }
  }
}
