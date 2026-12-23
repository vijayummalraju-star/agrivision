import { useCallback, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as Speech from 'expo-speech';
import { chunkResultSpeech } from '@/src/components/scan/resultSpeech';
import type { LocaleCode } from '@/src/store/settingsStore';

type Playback = { id: string; timeout?: ReturnType<typeof setTimeout> };
export type ReadAloudError = 'voiceUnavailable' | 'speechFailed';
export type SpeechText = { locale: LocaleCode; lines: string[] };

const preferredLanguage: Record<LocaleCode, string> = {
  en: 'en-IN',
  te: 'te-IN',
  hi: 'hi-IN',
};

const speechStartTimeoutMs = 15000;

/**
 * Reads text aloud with the phone's own voices, one text at a time.
 * `id` names the text, so a screen with several of them can mark the right one.
 */
export function useReadAloud() {
  const playback = useRef<Playback | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [error, setError] = useState<{ id: string; reason: ReadAloudError } | null>(null);

  const stop = useCallback(() => {
    const current = playback.current;
    if (!current) return;
    playback.current = null;
    clearTimeout(current.timeout);
    setPlayingId(null);
    void Speech.stop().catch(() => undefined);
  }, []);

  useFocusEffect(useCallback(() => stop, [stop]));

  const toggle = async (id: string, getText: () => SpeechText) => {
    const previous = playback.current;
    if (previous) {
      stop();
      if (previous.id === id) return;
      // Let the engine drop the previous text before the next one is queued.
      await Speech.stop().catch(() => undefined);
      if (playback.current) return;
    }

    const current: Playback = { id };
    playback.current = current;
    setPlayingId(id);
    setError(null);

    const finish = () => {
      if (playback.current !== current) return;
      playback.current = null;
      clearTimeout(current.timeout);
      setPlayingId(null);
    };
    const fail = () => {
      if (playback.current !== current) return;
      stop();
      setError({ id, reason: 'speechFailed' });
    };

    try {
      const { locale, lines } = getText();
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
        setError({ id, reason: 'voiceUnavailable' });
        return;
      }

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

  return { playingId, error, toggle, stop };
}
