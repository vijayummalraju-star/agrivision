import { useCallback, useEffect, useRef, useState } from 'react';
import { translateScanResult } from '@/src/services/scans';
import type { LocaleCode } from '@/src/store/settingsStore';
import type { AnalyzePlantResponse } from '@/src/types/ai';
import { errorMessageKey } from '@/src/utils/errors';

/** Language shown on a scan result. The server saves each translation after the first request. */
export function useScanTranslation(scanId: string | undefined) {
  const [chosen, setChosen] = useState<LocaleCode | null>(null);
  const [done, setDone] = useState<Partial<Record<LocaleCode, AnalyzePlantResponse>>>({});
  const [loading, setLoading] = useState(false);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const request = useRef(0);

  useEffect(
    () => () => {
      request.current += 1;
    },
    [],
  );

  const choose = useCallback(
    async (locale: LocaleCode, sourceLocale: LocaleCode) => {
      const current = ++request.current;
      setChosen(locale);
      setErrorKey(null);
      if (!scanId || locale === sourceLocale || done[locale]) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const analysis = await translateScanResult(scanId, locale);
        if (request.current !== current) return;
        setDone((all) => ({ ...all, [locale]: analysis }));
      } catch (error) {
        if (request.current !== current) return;
        // Go back to the text that is really on screen.
        setChosen(null);
        setErrorKey(errorMessageKey(error, 'errors.translationFailed'));
      }
      setLoading(false);
    },
    [scanId, done],
  );

  return { chosen, translation: chosen ? done[chosen] : undefined, loading, errorKey, choose };
}
