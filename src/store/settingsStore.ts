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
  setThemePreference: (value: ThemePreference) => void;
  setLocale: (value: LocaleCode) => void;
  setNotificationsEnabled: (value: boolean) => void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      themePreference: 'system',
      locale: null,
      notificationsEnabled: true,
      setThemePreference: (themePreference) => set({ themePreference }),
      setLocale: (locale) => set({ locale }),
      setNotificationsEnabled: (notificationsEnabled) => set({ notificationsEnabled }),
    }),
    {
      name: 'agrivision-settings',
      // Historical versions persisted consent locally; never hydrate that cache.
      partialize: ({ themePreference, locale, notificationsEnabled }) => ({
        themePreference,
        locale,
        notificationsEnabled,
      }),
      version: 1,
      migrate: (previous) => {
        const { themePreference, locale, notificationsEnabled } = previous as Partial<SettingsState>;
        return { themePreference, locale, notificationsEnabled };
      },
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
