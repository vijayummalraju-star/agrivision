import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as Speech from 'expo-speech';
import en from '@/src/i18n/locales/en.json';
import '@/src/i18n';
import { ReadScanResult } from '@/src/components/scan/ReadScanResult';
import type { AnalyzePlantResponse } from '@/src/types/ai';

jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void | (() => void)) =>
    jest.requireActual('react').useEffect(effect, [effect]),
}));
jest.mock('expo-speech', () => ({
  getAvailableVoicesAsync: jest.fn(),
  maxSpeechInputLength: 4000,
  speak: jest.fn(),
  stop: jest.fn(async () => undefined),
}));

const symptom = 'ఆకులపై గోధుమ రంగు మచ్చలు ఉన్నాయి';

const analysis: AnalyzePlantResponse = {
  schemaVersion: '1.0',
  plantName: null,
  assessmentStatus: 'possible_issue',
  issues: [],
  educationalNotes: '',
  visibleSymptoms: [symptom],
  careSuggestions: [],
  disclaimer: '',
  sourcesSuggested: [],
};

const voices = [
  { language: 'en-IN', identifier: 'english', name: 'English', quality: 'Default' },
  { language: 'te-IN', identifier: 'telugu', name: 'Telugu', quality: 'Default' },
] as Speech.Voice[];

beforeEach(() => {
  jest.clearAllMocks();
});

test('plays the matching voice and stops when the screen is left', async () => {
  jest.mocked(Speech.getAvailableVoicesAsync).mockResolvedValue(voices);
  const { unmount } = await render(
    <ReadScanResult analysis={analysis} appLocale="en" isDemo={false} />,
  );

  await fireEvent.press(screen.getByRole('button', { name: en.result.listen }));
  await waitFor(() =>
    expect(Speech.speak).toHaveBeenCalledWith(
      expect.stringContaining(symptom),
      expect.objectContaining({ voice: 'telugu' }),
    ),
  );
  expect(screen.getByRole('button', { name: en.result.stopReading })).toBeTruthy();

  await unmount();
  expect(Speech.stop).toHaveBeenCalledTimes(1);
});

test('shows a missing-voice message instead of reading Telugu in an English voice', async () => {
  jest.mocked(Speech.getAvailableVoicesAsync).mockResolvedValue(voices.slice(0, 1));
  await render(<ReadScanResult analysis={analysis} appLocale="en" isDemo={false} />);

  await fireEvent.press(screen.getByRole('button', { name: en.result.listen }));
  expect(await screen.findByText(en.result.voiceUnavailable)).toBeTruthy();
  expect(Speech.speak).not.toHaveBeenCalled();
});
