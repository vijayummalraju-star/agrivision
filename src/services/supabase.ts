import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { APP_CONFIG, assertSupabaseConfigured } from '@/src/constants/config';
import { createChunkedStorage } from '@/src/services/secureSessionStorage';

assertSupabaseConfigured();

export const supabase: SupabaseClient = createClient(
  APP_CONFIG.supabaseUrl || 'https://placeholder.supabase.co',
  APP_CONFIG.supabaseAnonKey || 'placeholder',
  {
    auth: {
      storage: createChunkedStorage(SecureStore),
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
      flowType: 'pkce',
    },
  },
);

export function isSupabaseReady(): boolean {
  return Boolean(APP_CONFIG.supabaseUrl && APP_CONFIG.supabaseAnonKey);
}
