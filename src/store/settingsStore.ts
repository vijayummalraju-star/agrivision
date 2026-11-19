import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type ThemePreference = 'system' | 'light' | 'dark';
export type LocaleCode = 'en' | 'te' | 'hi';

type SettingsState = {
  themePreference: ThemePreference;
  /** Null until the user picks a language; the device language is used until then. */
  locale: LocaleCode | null;
  notificationsEnabled: boolean;
  /**
   * When each account on this device agreed to AI processing of photos.
   * Kept here so the answer is known offline; also saved to profiles.ai_consent_at.
   */
  aiConsent: Record<string, string>;
  setThemePreference: (value: ThemePreference) => void;
  setLocale: (value: LocaleCode) => void;
  setNotificationsEnabled: (value: boolean) => void;
  setAiConsent: (userId: string, at: string) => void;
  clearAiConsent: (userId: string) => void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      themePreference: 'system',
      locale: null,
      notificationsEnabled: true,
      aiConsent: {},
      setThemePreference: (themePreference) => set({ themePreference }),
      setLocale: (locale) => set({ locale }),
      setNotificationsEnabled: (notificationsEnabled) => set({ notificationsEnabled }),
      setAiConsent: (userId, at) =>
        set((state) => ({ aiConsent: { ...state.aiConsent, [userId]: at } })),
      clearAiConsent: (userId) =>
        set((state) => {
          const next = { ...state.aiConsent };
          delete next[userId];
          return { aiConsent: next };
        }),
    }),
    {
      name: 'agrivision-settings',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
