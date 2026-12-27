import { deviceLocale } from '@/src/i18n';
import { useSettingsStore, type LocaleCode } from '@/src/store/settingsStore';

/** Language chosen in Settings, or the phone's language when none was chosen. */
export function useLocale(): LocaleCode {
  const chosen = useSettingsStore((s) => s.locale);
  return chosen ?? deviceLocale;
}
