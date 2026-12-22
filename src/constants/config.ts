export const APP_CONFIG = {
  name: 'AgriVision AI',
  tagline: 'Scan. Detect. Protect.',
  version: '1.2.0',
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
  appEnv: process.env.EXPO_PUBLIC_APP_ENV ?? 'development',
  demoMode: process.env.EXPO_PUBLIC_DEMO_MODE === 'true',
  storageBucket: 'plant-images',
  avatarBucket: 'avatars',
  /** Largest photo accepted from the camera or gallery before compression. */
  maxImageBytes: 20 * 1024 * 1024,
  /** Largest file the server accepts after compression. */
  maxUploadBytes: 10 * 1024 * 1024,
  /** Longest side, in pixels, of the photo that is uploaded. */
  maxImageDimension: 1600,
  /** Photos smaller than this on the shortest side are too small to assess. */
  minImageDimension: 320,
  compressedQuality: 0.8,
  /** Types the picker may return. Everything is re-encoded to JPEG before upload. */
  allowedMimeTypes: [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'image/heic',
    'image/heif',
  ] as const,
  /** Private images are shown through links that expire after this many seconds. */
  signedUrlSeconds: 300,
  scanTimeoutMs: 90_000,
  historyPageSize: 15,
  offlineQueueKey: '@agrivision/offline_queue',
  /** How long to wait before sending offline drafts again after a temporary failure. */
  offlineRetryMs: 30_000,
  /** The same, after the daily scan limit was reached. */
  offlineDailyLimitRetryMs: 60 * 60 * 1000,
  /** A scan with no result after this long has stopped; same limit as the server. */
  scanStaleMs: 2 * 60 * 1000,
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
