import { useTranslation } from 'react-i18next';
import { getResultSpeechLocale, makeResultSpeech } from '@/src/components/scan/resultSpeech';
import { Button } from '@/src/components/ui/Button';
import { Notice } from '@/src/components/ui/Notice';
import { useReadAloud } from '@/src/hooks/useReadAloud';
import type { LocaleCode } from '@/src/store/settingsStore';
import type { AnalyzePlantResponse } from '@/src/types/ai';

type Props = {
  analysis: AnalyzePlantResponse;
  appLocale: LocaleCode;
  isDemo: boolean;
};

export function ReadScanResult({ analysis, appLocale, isDemo }: Props) {
  const { t, i18n } = useTranslation();
  const { playingId, error, toggle } = useReadAloud();

  const listen = () =>
    toggle('result', () => {
      const locale = getResultSpeechLocale(analysis, appLocale, isDemo);
      return { locale, lines: makeResultSpeech(analysis, isDemo, i18n.getFixedT(locale)) };
    });

  return (
    <>
      <Button
        title={t(playingId ? 'result.stopReading' : 'result.listen')}
        variant="secondary"
        onPress={() => void listen()}
        fullWidth
      />
      {error ? <Notice tone="error" message={t(`result.${error.reason}`)} /> : null}
    </>
  );
}
