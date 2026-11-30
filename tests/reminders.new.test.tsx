import { fireEvent, render, screen } from '@testing-library/react-native';
import i18n from '@/src/i18n';
import en from '@/src/i18n/locales/en.json';
import NewReminderScreen from '@/app/reminders/new';
import { useCreateReminder } from '@/src/hooks/useReminders';

jest.mock('@/src/components/ui/Screen', () => {
  const React = require('react');
  const { ScrollView } = require('react-native');
  return {
    Screen: ({ children, footer }: { children: React.ReactNode; footer?: React.ReactNode }) =>
      React.createElement(ScrollView, null, children, footer),
  };
});

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) },
  useLocalSearchParams: () => ({}),
}));

jest.mock('expo-network', () => ({
  useNetworkState: () => ({ isConnected: true, isInternetReachable: true }),
}));

jest.mock('@/src/hooks/usePlants', () => ({ usePlants: () => ({ data: [] }) }));

jest.mock('@/src/hooks/useReminders', () => {
  const mutate = jest.fn();
  return { useCreateReminder: () => ({ mutate, isPending: false }) };
});

describe('new reminder screen', () => {
  beforeEach(async () => {
    jest.useFakeTimers({ now: new Date(2026, 5, 15, 10, 30, 0) }); // Monday 10:30
    await i18n.changeLanguage('en');
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('schedules a daily reminder from the next matching hour, not a later start day', async () => {
    await render(<NewReminderScreen />);
    await fireEvent.press(screen.getByText(en.reminders.start['7']));
    await fireEvent.press(screen.getByText(en.reminders.times['18']));
    await fireEvent.press(screen.getByText(en.reminders.recurrence.daily));

    // The phone's daily trigger ignores a start date, so the screen does not offer one.
    expect(screen.queryByText(en.reminders.startLabel)).toBeNull();

    await fireEvent.press(screen.getByText(en.reminders.save));
    const input = jest.mocked(useCreateReminder().mutate).mock.calls[0][0];
    expect(input.recurrence).toBe('daily');
    expect(input.when).toEqual(new Date(2026, 5, 15, 18, 0, 0));
  });
});
