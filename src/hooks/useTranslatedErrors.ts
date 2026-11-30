import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { validationKey } from '@/src/utils/format';

/** Translated text for a form field error (schemas carry i18n keys). */
export function useFieldError() {
  const { t } = useTranslation();
  return useCallback(
    (error?: { message?: string }) => {
      const key = validationKey(error?.message);
      return key ? t(key) : undefined;
    },
    [t],
  );
}
