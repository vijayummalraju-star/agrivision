import type { Session } from '@supabase/supabase-js';
import * as Notifications from 'expo-notifications';
import { restoreReminders } from '@/src/services/reminders';
import { supabase } from '@/src/services/supabase';
import { useAuthStore } from '@/src/store/authStore';
import type { Reminder } from '@/src/types/database';

jest.mock('expo-notifications', () => ({
  ...jest.requireActual('expo-notifications'),
  setNotificationHandler: jest.fn(),
  getAllScheduledNotificationsAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(async ({ identifier }: { identifier: string }) => identifier),
  cancelScheduledNotificationAsync: jest.fn(),
}));

const NOW = Date.parse('2026-12-22T10:00:00Z');
const schedule = jest.mocked(Notifications.scheduleNotificationAsync);
const cancel = jest.mocked(Notifications.cancelScheduledNotificationAsync);

const saved = (id: string, extra: Partial<Reminder> = {}) =>
  ({
    id,
    title: id,
    body: '',
    due_at: '2026-12-25T07:00:00Z',
    recurrence: 'none',
    notification_id: `other-phone-${id}`,
    ...extra,
  }) as Reminder;

function mockSaved(rows: Reminder[]) {
  const query = { select: () => query, eq: () => query, order: async () => ({ data: rows, error: null }) };
  jest.spyOn(supabase, 'from').mockReturnValue(query as never);
}

function mockPhone(ids: string[], granted = true) {
  jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue({ granted } as never);
  jest
    .mocked(Notifications.getAllScheduledNotificationsAsync)
    .mockResolvedValue(ids.map((identifier) => ({ identifier, content: { data: { reminderOwnerId: 'a' } } })) as never);
}

beforeEach(() => {
  jest.clearAllMocks();
  useAuthStore.getState().setSession({ user: { id: 'a' } } as Session);
});

it('schedules missing reminders, skips passed ones and removes ones deleted elsewhere', async () => {
  mockPhone(['here', 'deleted-elsewhere']);
  mockSaved([
    saved('new-phone'),
    saved('passed', { due_at: '2026-12-01T07:00:00Z' }),
    saved('daily', { due_at: '2026-12-01T07:00:00Z', recurrence: 'daily' }),
    saved('kept', { notification_id: 'here' }),
  ]);
  await restoreReminders('a', NOW);
  expect(schedule.mock.calls.map(([request]) => request.identifier)).toEqual([
    'reminder-new-phone',
    'reminder-daily',
  ]);
  expect(cancel.mock.calls).toEqual([['deleted-elsewhere']]);
});

it('does nothing without permission', async () => {
  mockPhone([], false);
  mockSaved([saved('x')]);
  await restoreReminders('a', NOW);
  expect(schedule).not.toHaveBeenCalled();
});
