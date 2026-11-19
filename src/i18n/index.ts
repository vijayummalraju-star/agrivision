/* eslint-disable import/no-named-as-default-member -- i18next default export is the supported API */
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as Localization from 'expo-localization';
import en from '@/src/i18n/locales/en.json';
import te from '@/src/i18n/locales/te.json';
import hi from '@/src/i18n/locales/hi.json';
import type { LocaleCode } from '@/src/store/settingsStore';

export const SUPPORTED_LOCALES: { code: LocaleCode; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'te', label: 'తెలుగు' },
  { code: 'hi', label: 'हिन्दी' },
];

export function toLocaleCode(value: string | null | undefined): LocaleCode {
  return value === 'te' || value === 'hi' ? value : 'en';
}

/** Language of the phone, used until the user picks one in Settings. */
export const deviceLocale: LocaleCode = toLocaleCode(Localization.getLocales()[0]?.languageCode);

void i18next.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    te: { translation: te },
    hi: { translation: hi },
  },
  lng: deviceLocale,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export function setAppLanguage(locale: LocaleCode) {
  if (i18next.language !== locale) void i18next.changeLanguage(locale);
}

export default i18next;
