import { useCallback, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as Speech from 'expo-speech';
import { useTranslation } from 'react-i18next';
import {
  chunkResultSpeech,
  getResultSpeechLocale,
  makeResultSpeech,
} from '@/src/components/scan/resultSpeech';
import { Button } from '@/src/components/ui/Button';
import { Notice } from '@/src/components/ui/Notice';
import type { LocaleCode } from '@/src/store/settingsStore';
import type { AnalyzePlantResponse } from '@/src/types/ai';

type Props = {
  analysis: AnalyzePlantResponse;
  appLocale: LocaleCode;
  isDemo: boolean;
};

type Playback = { timeout?: ReturnType<typeof setTimeout> };

const preferredLanguage: Record<LocaleCode, string> = {
  en: 'en-IN',
  te: 'te-IN',
  hi: 'hi-IN',
};

const speechStartTimeoutMs = 15000;

export function ReadScanResult({ analysis, appLocale, isDemo }: Props) {
  const { t, i18n } = useTranslation();
  const playback = useRef<Playback | null>(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<'voiceUnavailable' | 'speechFailed' | null>(null);

  const stop = useCallback(() => {
    const current = playback.current;
    if (!current) return;
    playback.current = null;
    clearTimeout(current.timeout);
    setPlaying(false);
    void Speech.stop().catch(() => undefined);
  }, []);

  useFocusEffect(useCallback(() => stop, [stop]));

  const listen = async () => {
    if (playback.current) {
      stop();
      return;
    }

    const current: Playback = {};
    playback.current = current;
    setPlaying(true);
    setError(null);

    const finish = () => {
      if (playback.current !== current) return;
      playback.current = null;
      clearTimeout(current.timeout);
      setPlaying(false);
    };
    const fail = () => {
      if (playback.current !== current) return;
      stop();
      setError('speechFailed');
    };

    try {
      const locale = getResultSpeechLocale(analysis, appLocale, isDemo);
      const language = preferredLanguage[locale];
      current.timeout = setTimeout(fail, speechStartTimeoutMs);
      const voices = await Speech.getAvailableVoicesAsync();
      if (playback.current !== current) return;
      clearTimeout(current.timeout);

      const tag = (voice: Speech.Voice) => voice.language.replace(/_/g, '-').toLowerCase();
      const voice =
        voices.find((item) => tag(item) === language.toLowerCase()) ??
        voices.find((item) => tag(item).split('-')[0] === locale);

      if (!voice) {
        finish();
        setError('voiceUnavailable');
        return;
      }

      const lines = makeResultSpeech(analysis, isDemo, i18n.getFixedT(locale));
      const chunks = chunkResultSpeech(lines, Math.min(Speech.maxSpeechInputLength, 400));
      const speakNext = (index: number) => {
        if (playback.current !== current) return;
        const chunk = chunks[index];
        if (!chunk) {
          finish();
          return;
        }

        current.timeout = setTimeout(fail, speechStartTimeoutMs);
        try {
          Speech.speak(chunk, {
            // Android's locale builder expects a base language here. The voice
            // identifier handles the region on every platform.
            language: Platform.OS === 'android' ? locale : voice.language,
            voice: voice.identifier,
            onStart: () => clearTimeout(current.timeout),
            onDone: () => {
              clearTimeout(current.timeout);
              speakNext(index + 1);
            },
            onStopped: finish,
            onError: fail,
          });
        } catch {
          fail();
        }
      };
      speakNext(0);
    } catch {
      fail();
    }
  };

  return (
    <>
      <Button
        title={t(playing ? 'result.stopReading' : 'result.listen')}
        variant="secondary"
        onPress={() => void listen()}
        fullWidth
      />
      {error ? <Notice tone="error" message={t(`result.${error}`)} /> : null}
    </>
  );
}
