import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AssistantListScreen from '@/app/assistant/index';
import i18n from '@/src/i18n';
import en from '@/src/i18n/locales/en.json';

const mockPush = jest.fn();

jest.mock('@/src/hooks/useScreenMetrics', () => ({
  useScreenMetrics: () => ({
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    keyboardOpen: false,
    keyboardOffset: 0,
    androidPadding: 0,
    inTabs: false,
  }),
}));

jest.mock('expo-router', () => ({
  router: {
    push: (...args: unknown[]) => mockPush(...args),
    back: jest.fn(),
    replace: jest.fn(),
    canGoBack: () => true,
  },
}));

jest.mock('@/src/hooks/useNetwork', () => ({
  useNetwork: () => ({ isConnected: true, type: 'wifi' }),
}));

jest.mock('@/src/hooks/useAssistant', () => ({
  useConversations: () => ({
    data: [
      {
        id: 'c1',
        user_id: 'u1',
        title: 'Tomato leaves',
        created_at: '2026-06-01T00:00:00.000Z',
        updated_at: '2026-06-01T00:00:00.000Z',
      },
    ],
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch: jest.fn(),
  }),
  useDeleteConversation: () => ({ mutate: jest.fn(), isPending: false }),
  useDeleteAllConversations: () => ({ mutate: jest.fn(), isPending: false }),
}));

const safeArea = {
  insets: { top: 0, bottom: 34, left: 0, right: 0 },
  frame: { x: 0, y: 0, width: 320, height: 640 },
};

describe('garden assistant list', () => {
  beforeEach(async () => {
    mockPush.mockClear();
    await i18n.changeLanguage('en');
  });

  it('keeps delete separate from opening the conversation', async () => {
    await render(
      <SafeAreaProvider initialMetrics={safeArea}>
        <AssistantListScreen />
      </SafeAreaProvider>,
    );

    const title = 'Tomato leaves';
    expect(screen.getByRole('button', { name: en.assistant.openLabel.replace('{{title}}', title) })).toBeTruthy();
    expect(screen.getByRole('button', { name: en.assistant.deleteLabel.replace('{{title}}', title) })).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: en.assistant.deleteLabel.replace('{{title}}', title) }));
    expect(mockPush).not.toHaveBeenCalled();
  });
});
