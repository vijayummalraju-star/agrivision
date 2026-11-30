import type { TFunction } from 'i18next';
import type { LocaleCode } from '@/src/store/settingsStore';
import type { AnalyzePlantResponse } from '@/src/types/ai';

export function getResultSpeechLocale(
  analysis: AnalyzePlantResponse,
  appLocale: LocaleCode,
  isDemo: boolean,
): LocaleCode {
  if (isDemo) return 'en';

  // Older results don't store their language. Match the script in the
  // descriptive text, where scientific plant names won't skew the choice.
  const text = [
    ...(analysis.visibleSymptoms ?? []),
    ...analysis.issues.map((issue) => issue.description),
    analysis.uncertaintyNote,
    analysis.educationalNotes,
    ...analysis.careSuggestions,
  ].join(' ');
  const telugu = text.match(/[\u0C00-\u0C7F]/g)?.length ?? 0;
  const hindi = text.match(/[\u0900-\u097F]/g)?.length ?? 0;
  if (telugu || hindi) return telugu >= hindi ? 'te' : 'hi';
  return /[a-z]/i.test(text) ? 'en' : appLocale;
}

export function makeResultSpeech(
  analysis: AnalyzePlantResponse,
  isDemo: boolean,
  t: TFunction,
): string[] {
  const symptoms = analysis.visibleSymptoms ?? [];
  const care = analysis.careSuggestions;
  return [
    ...(isDemo ? [t('demo.title'), t('demo.body')] : []),
    analysis.plantName || t('result.unknownPlant'),
    t(`result.statusHelp.${analysis.assessmentStatus}`),
    ...(analysis.uncertaintyNote ? [analysis.uncertaintyNote] : []),
    ...(symptoms.length ? [t('result.symptomsTitle'), ...symptoms] : []),
    ...(analysis.issues.length
      ? [
          t('result.issuesTitle'),
          ...analysis.issues.flatMap((issue) => [issue.name, issue.description]),
        ]
      : []),
    ...(analysis.educationalNotes ? [t('result.notesTitle'), analysis.educationalNotes] : []),
    ...(care.length ? [t('result.careTitle'), ...care] : []),
    ...(analysis.consultExpert ? [t('result.consultBody')] : []),
    t('disclaimer.educational'),
  ]
    .map((line) => line.trim())
    .filter(Boolean);
}

export function chunkResultSpeech(lines: string[], limit: number): string[] {
  const chunks: string[] = [];
  let chunk = '';
  for (const line of lines) {
    const sentence = /[.!?।…]$/.test(line) ? line : `${line}.`;
    for (const word of sentence.split(/\s+/)) {
      const next = chunk ? `${chunk} ${word}` : word;
      if (next.length <= limit) {
        chunk = next;
      } else {
        if (chunk) chunks.push(chunk);
        chunk = '';
        // Screen text is validated, but an unbroken word can still exceed the limit.
        let part = '';
        for (const character of word) {
          if (part.length + character.length > limit) {
            chunks.push(part);
            part = '';
          }
          part += character;
        }
        chunk = part;
      }
    }
  }
  if (chunk) chunks.push(chunk);
  return chunks;
}
