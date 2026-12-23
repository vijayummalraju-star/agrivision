import { cancelReminder } from '@/src/services/notifications';
import { completeReminder, isDoneToday } from '@/src/services/reminders';
import { supabase } from '@/src/services/supabase';
import type { Reminder } from '@/src/types/database';

jest.mock('@/src/services/supabase', () => ({ supabase: { from: jest.fn() } }));
jest.mock('@/src/services/notifications', () => ({
  cancelReminder: jest.fn(),
  scheduleLocalReminder: jest.fn(),
}));

const reminder = (overrides: Partial<Reminder> = {}): Reminder => ({
  id: 'r1',
  user_id: 'u1',
  plant_id: 'p1',
  title: 'Water the plant',
  body: 'Check the soil.',
  due_at: '2026-12-20T07:00:00Z',
  completed: false,
  recurrence: 'none',
  notification_id: 'n1',
  created_at: '2026-12-19T07:00:00Z',
  updated_at: '2026-12-19T07:00:00Z',
  ...overrides,
});

describe('completeReminder', () => {
  const eq = jest.fn();
  const update = jest.fn(() => ({ eq }));
  const insert = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    eq.mockResolvedValue({ error: null });
    insert.mockResolvedValue({ error: null });
    jest.mocked(supabase.from).mockReturnValue({ update, insert } as never);
  });

  it('finishes a one-time reminder and stops its notification', async () => {
    await completeReminder(reminder());
    expect(update).toHaveBeenCalledWith({ completed: true, notification_id: null });
    expect(eq).toHaveBeenCalledWith('id', 'r1');
    expect(cancelReminder).toHaveBeenCalledWith('n1');
  });

  it('keeps the notification when saving fails', async () => {
    eq.mockResolvedValue({ error: new Error('offline') });
    await expect(completeReminder(reminder())).rejects.toThrow('offline');
    expect(cancelReminder).not.toHaveBeenCalled();
  });

  it('keeps a repeating reminder ringing and adds a finished copy', async () => {
    await completeReminder(reminder({ recurrence: 'daily' }));
    expect(update).not.toHaveBeenCalled();
    expect(cancelReminder).not.toHaveBeenCalled();
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Water the plant', plant_id: 'p1', recurrence: 'none', completed: true }),
    );
    expect(insert.mock.calls[0][0]).not.toHaveProperty('notification_id');
  });
});

describe('isDoneToday', () => {
  const now = new Date(2026, 11, 23, 18);
  const done = (at: Date, overrides: Partial<Reminder> = {}) =>
    reminder({ id: 'done', completed: true, updated_at: at.toISOString(), ...overrides });

  it('is true only for the same repeating task on the same day', () => {
    const daily = reminder({ recurrence: 'daily' });
    expect(isDoneToday(daily, [done(new Date(2026, 11, 23, 7))], now)).toBe(true);
    expect(isDoneToday(daily, [done(new Date(2026, 11, 22, 23))], now)).toBe(false);
    expect(isDoneToday(daily, [done(now, { plant_id: 'p2' })], now)).toBe(false);
    expect(isDoneToday(reminder(), [done(now)], now)).toBe(false);
  });
});

describe('completing a reminder that was restored or edited on this phone', () => {
  it('also cancels the notification id it has here', async () => {
    const eq = jest.fn().mockResolvedValue({ error: null });
    jest.mocked(supabase.from).mockReturnValue({ update: () => ({ eq }) } as never);
    jest.mocked(cancelReminder).mockClear();
    await completeReminder(reminder({ notification_id: 'other-phone' }));
    expect(jest.mocked(cancelReminder).mock.calls).toEqual([['other-phone'], ['reminder-r1']]);
  });
});
