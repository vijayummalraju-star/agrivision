import type { TFunction } from 'i18next';
import {
  chunkResultSpeech,
  getResultSpeechLocale,
  makeResultSpeech,
} from '@/src/components/scan/resultSpeech';
import type { AnalyzePlantResponse } from '@/src/types/ai';

const analysis: AnalyzePlantResponse = {
  schemaVersion: '1.0',
  plantName: 'Solanum lycopersicum',
  assessmentStatus: 'possible_issue',
  issues: [],
  educationalNotes: '',
  careSuggestions: [],
  disclaimer: '',
  sourcesSuggested: [],
};

test.each([
  ['ఆకులపై గోధుమ రంగు మచ్చలు ఉన్నాయి', 'te'],
  ['पत्तियों पर भूरे धब्बे हैं', 'hi'],
  ['There are brown spots on the leaves', 'en'],
] as const)('chooses the saved result language for %s', (description, locale) => {
  expect(getResultSpeechLocale({ ...analysis, visibleSymptoms: [description] }, 'hi', false)).toBe(
    locale,
  );
});

test('reads demo labels, uncertainty, educational notes, care advice, and the disclaimer', () => {
  const result = {
    ...analysis,
    uncertaintyNote: 'The image is blurry',
    educationalNotes: 'Brown spots can have several causes',
    careSuggestions: ['Look at nearby leaves'],
  };
  const t = ((key: string) => key) as TFunction;

  expect(getResultSpeechLocale(result, 'te', true)).toBe('en');
  expect(makeResultSpeech(result, true, t)).toEqual([
    'demo.title',
    'demo.body',
    'Solanum lycopersicum',
    'result.statusHelp.possible_issue',
    'The image is blurry',
    'result.notesTitle',
    'Brown spots can have several causes',
    'result.careTitle',
    'Look at nearby leaves',
    'disclaimer.educational',
  ]);
});

test('keeps speech chunks within the engine limit, including long unbroken text', () => {
  const first = 'Check other leaves';
  const longWord = 'ఆ'.repeat(80);
  const chunks = chunkResultSpeech([first, longWord], 24);

  expect(chunks[0]).toBe(`${first}.`);
  expect(chunks.every((chunk) => chunk.length <= 24)).toBe(true);
  expect(chunks.slice(1).join('')).toBe(`${longWord}.`);
});
