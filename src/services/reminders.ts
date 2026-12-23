import { supabase } from '@/src/services/supabase';
import { cancelReminder, scheduleLocalReminder } from '@/src/services/notifications';
import { useAuthStore } from '@/src/store/authStore';
import type { Reminder, ReminderRecurrence } from '@/src/types/database';

export type ReminderKind = 'inspect' | 'water' | 'rescan' | 'care';

export type ReminderInput = {
  title: string;
  body: string;
  when: Date;
  recurrence: ReminderRecurrence;
  plantId?: string | null;
};

/** Next time the clock reads `hour`:00, at least `daysAhead` days from now. */
export function nextOccurrence(daysAhead: number, hour: number, now: Date = new Date()): Date {
  const date = new Date(now);
  date.setDate(date.getDate() + daysAhead);
  date.setHours(hour, 0, 0, 0);
  if (date.getTime() <= now.getTime()) date.setDate(date.getDate() + 1);
  return date;
}

export async function listReminders(userId: string): Promise<Reminder[]> {
  const { data, error } = await supabase
    .from('reminders')
    .select('*')
    .eq('user_id', userId)
    .eq('completed', false)
    .order('due_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

/**
 * Schedules the notification on this device, then saves the reminder.
 * Throws 'errors.notificationsDenied' when notifications are not allowed.
 */
export async function createReminder(userId: string, input: ReminderInput): Promise<Reminder> {
  let current = useAuthStore.getState().user?.id === userId;
  const unsubscribe = useAuthStore.subscribe((state) => {
    current = current && state.user?.id === userId;
  });
  const ensureCurrentAccount = () => {
    if (!current) throw new Error('errors.sessionExpired');
  };
  let notificationId: string | null = null;

  try {
    ensureCurrentAccount();
    notificationId = await scheduleLocalReminder({
      ownerId: userId,
      title: input.title,
      body: input.body,
      when: input.when,
      recurrence: input.recurrence,
    }, ensureCurrentAccount);
    ensureCurrentAccount();
    if (!notificationId) throw new Error('errors.notificationsDenied');

    const { data, error } = await supabase
      .from('reminders')
      .insert({
        user_id: userId,
        plant_id: input.plantId ?? null,
        title: input.title,
        body: input.body,
        due_at: input.when.toISOString(),
        recurrence: input.recurrence,
        notification_id: notificationId,
      })
      .select('*')
      .single();
    if (error) throw error;
    ensureCurrentAccount();
    return data;
  } catch (error) {
    if (notificationId) await cancelReminder(notificationId);
    throw error;
  } finally {
    unsubscribe();
  }
}

export const CARE_HISTORY_LIMIT = 50;

/** Finished care tasks, newest first. `updated_at` is when a task was marked as done. */
export async function listCompletedReminders(userId: string): Promise<Reminder[]> {
  const { data, error } = await supabase
    .from('reminders')
    .select('*')
    .eq('user_id', userId)
    .eq('completed', true)
    .order('updated_at', { ascending: false })
    .limit(CARE_HISTORY_LIMIT);
  if (error) throw error;
  return data ?? [];
}

/**
 * Records that the task was done. A one-time reminder is finished and stops
 * ringing; a repeating one keeps ringing and a finished copy is added.
 */
export async function completeReminder(reminder: Reminder): Promise<void> {
  if (reminder.recurrence !== 'none') {
    const { error } = await supabase.from('reminders').insert({
      user_id: reminder.user_id,
      plant_id: reminder.plant_id,
      title: reminder.title,
      body: reminder.body,
      due_at: new Date().toISOString(),
      recurrence: 'none',
      completed: true,
    });
    if (error) throw error;
    return;
  }
  const { error } = await supabase
    .from('reminders')
    .update({ completed: true, notification_id: null })
    .eq('id', reminder.id);
  if (error) throw error;
  // Only after it was saved, so that a failed save does not silence the reminder.
  if (reminder.notification_id) await cancelReminder(reminder.notification_id);
}

/** True when this repeating task was already marked as done on the day of `now`. */
export function isDoneToday(reminder: Reminder, history: Reminder[], now: Date = new Date()): boolean {
  return (
    reminder.recurrence !== 'none' &&
    history.some(
      (done) =>
        done.title === reminder.title &&
        done.plant_id === reminder.plant_id &&
        new Date(done.updated_at).toDateString() === now.toDateString(),
    )
  );
}

export async function deleteReminder(reminder: Reminder): Promise<void> {
  if (reminder.notification_id) await cancelReminder(reminder.notification_id);
  const { error } = await supabase.from('reminders').delete().eq('id', reminder.id);
  if (error) throw error;
}
