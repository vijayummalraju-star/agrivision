import type { Session } from '@supabase/supabase-js';
import * as Notifications from 'expo-notifications';
import { cleanUpReminderOwnership, getScheduledReminderIds } from '@/src/services/notifications';
import { createReminder } from '@/src/services/reminders';
import { supabase } from '@/src/services/supabase';
import { useAuthStore } from '@/src/store/authStore';

jest.mock('expo-notifications', () => ({
  ...jest.requireActual('expo-notifications'),
  setNotificationHandler: jest.fn(),
  getAllScheduledNotificationsAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(),
}));

const auth = useAuthStore.getState();
const signIn = (id: string) => auth.setSession({ user: { id } } as Session);
const list = jest.mocked(Notifications.getAllScheduledNotificationsAsync);
const schedule = jest.mocked(Notifications.scheduleNotificationAsync);
const cancel = jest.mocked(Notifications.cancelScheduledNotificationAsync);

function reminder(identifier: string, ownerId?: string): Notifications.NotificationRequest {
  return {
    identifier,
    trigger: null,
    content: {
      title: null,
      subtitle: null,
      body: null,
      categoryIdentifier: null,
      threadIdentifier: null,
      sound: null,
      image: null,
      data: { reminderOwnerId: ownerId },
    },
  };
}

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue({ granted: true } as Notifications.NotificationPermissionsStatus);
  auth.reset();
});

it('removes departing and legacy notifications while preserving the active account’s reminder', async () => {
  signIn('b');
  list.mockResolvedValue([reminder('old', 'a'), reminder('current', 'b'), reminder('legacy')]);
  await cleanUpReminderOwnership('a');

  expect(cancel.mock.calls).toEqual([['old'], ['legacy']]);
  expect(await getScheduledReminderIds('b')).toEqual(['current']);
});

it('cancels a late scheduling result after an account switch', async () => {
  signIn('a');
  let finish!: (identifier: string) => void;
  let started!: () => void;
  const schedulingStarted = new Promise<void>((resolve) => { started = resolve; });
  schedule.mockImplementation(() => new Promise<string>((resolve) => {
    finish = resolve;
    started();
  }));
  const from = jest.spyOn(supabase, 'from');

  try {
    const pending = createReminder('a', {
      title: 'Plant reminder',
      body: 'Inspect the plant',
      when: new Date('2027-01-01T09:00:00Z'),
      recurrence: 'none',
    });
    await schedulingStarted;
    expect(schedule).toHaveBeenCalledWith(expect.objectContaining({
      content: expect.objectContaining({ data: { reminderOwnerId: 'a' } }),
    }));
    signIn('b');
    finish('late-reminder');
    await expect(pending).rejects.toThrow('errors.sessionExpired');
    expect(cancel).toHaveBeenCalledWith('late-reminder');
    expect(from).not.toHaveBeenCalled();
  } finally {
    from.mockRestore();
  }
});
