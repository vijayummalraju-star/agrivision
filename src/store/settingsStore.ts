import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type ThemePreference = 'system' | 'light' | 'dark';
export type LocaleCode = 'en' | 'te' | 'hi';

type SettingsState = {
  themePreference: ThemePreference;
  locale: LocaleCode;
  notificationsEnabled: boolean;
  setThemePreference: (value: ThemePreference) => void;
  setLocale: (value: LocaleCode) => void;
  setNotificationsEnabled: (value: boolean) => void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      themePreference: 'system',
      locale: 'en',
      notificationsEnabled: true,
      setThemePreference: (themePreference) => set({ themePreference }),
      setLocale: (locale) => set({ locale }),
      setNotificationsEnabled: (notificationsEnabled) => set({ notificationsEnabled }),
    }),
    {
      name: 'agrivision-settings',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);