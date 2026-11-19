import { SchedulableTriggerInputTypes } from 'expo-notifications';
import { buildTrigger } from '@/src/services/notifications';
import { nextOccurrence } from '@/src/services/reminders';

describe('nextOccurrence', () => {
  const now = new Date(2026, 5, 15, 10, 30, 0); // Monday 15 June 2026, 10:30

  it('returns the requested hour on a later day', () => {
    const when = nextOccurrence(1, 7, now);
    expect([when.getFullYear(), when.getMonth(), when.getDate()]).toEqual([2026, 5, 16]);
    expect([when.getHours(), when.getMinutes(), when.getSeconds()]).toEqual([7, 0, 0]);
  });

  it('counts whole days ahead', () => {
    expect(nextOccurrence(3, 12, now).getDate()).toBe(18);
    expect(nextOccurrence(7, 18, now).getDate()).toBe(22);
  });

  it('uses today when the hour is still to come', () => {
    const when = nextOccurrence(0, 18, now);
    expect(when.getDate()).toBe(15);
    expect(when.getHours()).toBe(18);
  });

  it('moves to tomorrow when the hour has already passed today', () => {
    const when = nextOccurrence(0, 7, now);
    expect(when.getDate()).toBe(16);
    expect(when.getHours()).toBe(7);
  });

  it('is always in the future and crosses month ends', () => {
    const endOfMonth = new Date(2026, 0, 31, 23, 0, 0);
    const when = nextOccurrence(1, 7, endOfMonth);
    expect(when.getTime()).toBeGreaterThan(endOfMonth.getTime());
    expect([when.getMonth(), when.getDate()]).toEqual([1, 1]);
  });

  it('does not change the date it was given', () => {
    const copy = new Date(now);
    nextOccurrence(3, 7, now);
    expect(now.getTime()).toBe(copy.getTime());
  });
});

describe('buildTrigger', () => {
  const when = new Date(2026, 5, 17, 18, 0, 0); // Wednesday

  it('uses a one-time date for reminders that do not repeat', () => {
    expect(buildTrigger(when, 'none')).toMatchObject({
      type: SchedulableTriggerInputTypes.DATE,
      date: when,
    });
  });

  it('repeats daily at the same time', () => {
    expect(buildTrigger(when, 'daily')).toMatchObject({
      type: SchedulableTriggerInputTypes.DAILY,
      hour: 18,
      minute: 0,
    });
  });

  it('repeats weekly on the same weekday, counting Sunday as 1', () => {
    expect(buildTrigger(when, 'weekly')).toMatchObject({
      type: SchedulableTriggerInputTypes.WEEKLY,
      weekday: 4,
      hour: 18,
      minute: 0,
    });
    expect(buildTrigger(new Date(2026, 5, 14, 7, 0, 0), 'weekly')).toMatchObject({ weekday: 1 });
    expect(buildTrigger(new Date(2026, 5, 20, 7, 0, 0), 'weekly')).toMatchObject({ weekday: 7 });
  });
});
