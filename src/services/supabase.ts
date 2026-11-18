import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { APP_CONFIG, assertSupabaseConfigured } from '@/src/constants/config';

const SecureStoreAdapter = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};

assertSupabaseConfigured();

export const supabase: SupabaseClient = createClient(
  APP_CONFIG.supabaseUrl || 'https://placeholder.supabase.co',
  APP_CONFIG.supabaseAnonKey || 'placeholder',
  {
    auth: {
      storage: SecureStoreAdapter,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  },
);

export function isSupabaseReady(): boolean {
  return Boolean(APP_CONFIG.supabaseUrl && APP_CONFIG.supabaseAnonKey);
}