import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { openURL } from 'expo-linking';
import * as Speech from 'expo-speech';
import ChatScreen from '@/app/assistant/[id]';
import DiseaseDetailScreen from '@/app/diseases/[id]';
import ExpertsScreen from '@/app/experts/index';
import PlantTimelineScreen from '@/app/plants/timeline/[id]';
import RemindersScreen from '@/app/reminders/index';
import { ResultNextSteps } from '@/src/components/scan/ResultNextSteps';
import i18n from '@/src/i18n';
import en from '@/src/i18n/locales/en.json';
import { useSettingsStore } from '@/src/store/settingsStore';
import type { AnalyzePlantResponse } from '@/src/types/ai';

const mockPush = jest.fn();
const mockSend = jest.fn();
const mockComplete = jest.fn();
let mockParams: Record<string, string> = {};

jest.mock('@/src/services/supabase', () => ({ supabase: {} }));
jest.mock('@/src/components/navigation/pushOnce', () => ({ pushOnce: (href: unknown) => mockPush(href) }));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => mockParams,
  useFocusEffect: (effect: () => void | (() => void)) => require('react').useEffect(effect, [effect]),
}));
jest.mock('expo-linking', () => ({ openURL: jest.fn(async () => true), openSettings: jest.fn() }));
jest.mock('expo-speech', () => ({
  maxSpeechInputLength: 4000,
  getAvailableVoicesAsync: jest.fn(async () => [{ identifier: 'v', language: 'en-IN' }]),
  speak: jest.fn(),
  stop: jest.fn(async () => undefined),
}));
jest.mock('@/src/components/ui/Screen', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    Screen: ({ children, footer }: { children: React.ReactNode; footer?: React.ReactNode }) =>
      React.createElement(View, null, children, footer),
  };
});
jest.mock('@/src/hooks/useListContentStyle', () => ({ useListContentStyle: () => ({}) }));
jest.mock('@/src/hooks/useResponsiveWidth', () => ({
  useResponsiveWidth: () => ({ columns: 1, windowWidth: 360, windowHeight: 640 }),
}));
jest.mock('@/src/hooks/useNetwork', () => ({ useNetwork: () => ({ isConnected: true }) }));

const mockQuery = (data: unknown) => ({
  data,
  isLoading: false,
  isError: false,
  isFetching: false,
  refetch: jest.fn(),
});

const mockDisease = {
  id: 'eb',
  common_name: 'Early blight',
  scientific_name: 'Alternaria solani',
  category: 'fungal',
  crops_affected: ['tomato'],
  symptoms: 'Rings on older leaves',
  management_cultural: 'Rotate',
  management_chemical: 'Ask locally first',
  prevention: 'Clean seed',
  sources: [],
  translations: { te: { common_name: 'ఆకు మాడు తెగులు', symptoms: 'వలయాకార మచ్చలు' } },
};
jest.mock('@/src/hooks/useDiseases', () => ({
  useDiseaseLibrary: () => mockQuery({ diseases: [mockDisease] }),
  useDisease: () => ({ ...mockQuery({}), disease: mockDisease }),
}));
jest.mock('@/src/hooks/useAssistant', () => ({
  useMessages: () =>
    mockQuery([
      { id: 'm1', role: 'user', content: 'Hello' },
      { id: 'm2', role: 'assistant', content: '**Water** early' },
    ]),
  useSendMessage: () => ({ mutate: mockSend, isPending: false }),
}));

const mockScan = (id: string, created_at: string, assessment_status: string, summary: string, status = 'completed') => ({
  id, created_at, assessment_status, summary, status, storage_path: `u/${id}.jpg`, plant_name: 'Tomato', crop_type: null,
});
jest.mock('@/src/hooks/useScans', () => ({
  useScanHistory: () => ({
    ...mockQuery({
      pages: [[
        mockScan('new', '2026-12-20T00:00:00Z', 'healthy', 'Clean leaves'),
        mockScan('bad', '2026-12-15T00:00:00Z', 'uncertain', 'Broken', 'failed'),
        mockScan('old', '2026-12-10T00:00:00Z', 'possible_issue', 'Brown spots'),
      ]],
    }),
    hasNextPage: false,
  }),
  useScanImageUrl: (path?: string) => mockQuery(path ? `https://img.test/${path}` : undefined),
}));
jest.mock('@/src/hooks/usePlants', () => ({
  usePlant: () => mockQuery({ id: 'p1', name: 'Bed 1' }),
  usePlants: () => mockQuery([{ id: 'p1', name: 'Bed 1' }]),
}));

const mockReminder = {
  id: 'r1', plant_id: 'p1', title: 'Water the plant', body: null, due_at: '2030-01-01T07:00:00Z',
  recurrence: 'none', completed: false, notification_id: 'n', updated_at: '2026-12-01T00:00:00Z',
};
jest.mock('@/src/hooks/useReminders', () => ({
  useReminders: () => mockQuery([mockReminder]),
  useCareHistory: () => mockQuery([{ ...mockReminder, id: 'r0', title: 'Inspected', completed: true }]),
  useScheduledReminderIds: () => mockQuery(['n']),
  useNotificationPermission: () => mockQuery(true),
  useDeleteReminder: () => ({ mutate: jest.fn(), isPending: false }),
  useCompleteReminder: () => ({ mutate: mockComplete, isPending: false }),
}));

const analysis: AnalyzePlantResponse = {
  schemaVersion: '1.0',
  plantName: 'Tomato',
  assessmentStatus: 'possible_issue',
  issues: [{ name: 'Early blight', description: 'Rings' }],
  educationalNotes: '',
  careSuggestions: [],
  disclaimer: 'Educational',
  sourcesSuggested: [],
} as never;

beforeEach(async () => {
  jest.clearAllMocks();
  mockParams = {};
  useSettingsStore.setState({ locale: 'en' });
  await i18n.changeLanguage('en');
});

describe('result next steps', () => {
  it('links related reading, the assistant and a rescan reminder', async () => {
    await render(<ResultNextSteps analysis={analysis} plantId="p1" cropType={null} />);
    expect(screen.getByText(en.result.relatedNote)).toBeTruthy();
    await fireEvent.press(screen.getByText('Early blight'));
    await fireEvent.press(screen.getByText(en.result.askAssistant));
    await fireEvent.press(screen.getByText(en.result.remindRescan));
    expect(mockPush.mock.calls.map(([href]) => href)).toEqual([
      '/diseases/eb',
      { pathname: '/assistant/[id]', params: { id: 'new', plantName: 'Tomato', crop: 'Tomato', issue: 'Early blight' } },
      { pathname: '/reminders/new', params: { kind: 'rescan', days: '5', plantId: 'p1' } },
    ]);
  });

  it('offers the library when no entry matches, and nothing for a photo without a plant', async () => {
    const view = await render(
      <ResultNextSteps analysis={{ ...analysis, issues: [{ name: 'Sunburn', description: '' }] } as never} />,
    );
    await fireEvent.press(screen.getByText(en.home.browseLibrary));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/diseases', params: { crop: 'tomato' } });
    await view.rerender(<ResultNextSteps analysis={{ ...analysis, assessmentStatus: 'not_a_plant' }} />);
    expect(screen.queryByText(en.result.nextTitle)).toBeNull();
  });
});

describe('assistant', () => {
  it('prefills a question from a scan, sends nothing by itself and passes the plant context', async () => {
    mockParams = { id: 'new', plantName: 'Tomato', crop: 'Tomato', issue: 'Early blight' };
    await render(<ChatScreen />);
    const question = en.assistant.askAboutIssue.replace('{{issue}}', 'Early blight');
    expect(screen.getByDisplayValue(question)).toBeTruthy();
    expect(mockSend).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByLabelText(en.assistant.send));
    expect(mockSend.mock.calls[0][0]).toMatchObject({
      message: question,
      plantContext: { plantName: 'Tomato', crop: 'Tomato' },
    });
  });

  it('reads only replies aloud, without Markdown', async () => {
    mockParams = { id: 'c1' };
    await render(<ChatScreen />);
    expect(screen.getAllByText(en.assistant.listen)).toHaveLength(1);
    await fireEvent.press(screen.getByText(en.assistant.listen));
    await waitFor(() => expect(Speech.speak).toHaveBeenCalled());
    expect(jest.mocked(Speech.speak).mock.calls[0][0]).toBe('Water early.');
    await fireEvent.press(screen.getByText(en.result.stopReading));
    expect(Speech.stop).toHaveBeenCalled();
    expect(screen.getByText(en.assistant.listen)).toBeTruthy();
  });
});

describe('plant timeline', () => {
  it('compares two finished scans, the earlier one first', async () => {
    mockParams = { id: 'p1' };
    await render(<PlantTimelineScreen />);
    expect(screen.queryByText('Broken')).toBeNull();
    const boxes = screen.getAllByRole('checkbox');
    expect(boxes).toHaveLength(2);
    await fireEvent.press(boxes[0]);
    expect(screen.queryByText(en.timeline.compareTitle)).toBeNull();
    await fireEvent.press(boxes[1]);
    expect(screen.getByText(en.timeline.compareNote)).toBeTruthy();
    // Panel first, then the list (newest first).
    expect(screen.getAllByText(/Clean leaves|Brown spots/).map((node) => node.props.children)).toEqual([
      'Brown spots', 'Clean leaves', 'Clean leaves', 'Brown spots',
    ]);
  });
});

describe('reminders', () => {
  it('marks a reminder as done once and shows the care history', async () => {
    await render(<RemindersScreen />);
    expect(screen.getByText('Inspected')).toBeTruthy();
    const button = screen.getByText(en.reminders.markDone);
    await fireEvent.press(button);
    await fireEvent.press(button);
    expect(mockComplete).toHaveBeenCalledTimes(1);
    expect(mockComplete.mock.calls[0][0]).toMatchObject({ id: 'r1' });
  });
});

describe('disease entry in Telugu', () => {
  it('says that the translation is a draft, keeps chemicals in English and can show English', async () => {
    useSettingsStore.setState({ locale: 'te' });
    await i18n.changeLanguage('te');
    await render(<DiseaseDetailScreen />);
    expect(screen.getByText('ఆకు మాడు తెగులు')).toBeTruthy();
    expect(screen.getByText('Ask locally first')).toBeTruthy();
    expect(screen.getByText(i18n.t('diseases.translationDraft'))).toBeTruthy();
    await fireEvent.press(screen.getByText(i18n.t('diseases.showEnglish')));
    expect(screen.getByText('Rings on older leaves')).toBeTruthy();
  });
});

describe('expert help', () => {
  it('opens the phone only after a tap and explains a failure', async () => {
    await render(<ExpertsScreen />);
    expect(openURL).not.toHaveBeenCalled();
    jest.mocked(openURL).mockRejectedValueOnce(new Error('no dialer'));
    await fireEvent.press(screen.getByText(en.experts.kccCall));
    expect(openURL).toHaveBeenCalledWith('tel:18001801551');
    expect(await screen.findByText(en.errors.openFailed)).toBeTruthy();
  });
});
