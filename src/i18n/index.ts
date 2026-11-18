/* eslint-disable import/no-named-as-default-member -- i18next default export is the supported API */
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as Localization from 'expo-localization';
import en from '@/src/i18n/locales/en.json';
import te from '@/src/i18n/locales/te.json';
import hi from '@/src/i18n/locales/hi.json';
import type { LocaleCode } from '@/src/store/settingsStore';

const deviceLang = Localization.getLocales()[0]?.languageCode ?? 'en';
const fallbackLng: LocaleCode =
  deviceLang === 'te' || deviceLang === 'hi' ? deviceLang : 'en';

void i18next.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    te: { translation: te },
    hi: { translation: hi },
  },
  lng: fallbackLng,
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export function setAppLanguage(locale: LocaleCode) {
  void i18next.changeLanguage(locale);
}

export default i18next;
