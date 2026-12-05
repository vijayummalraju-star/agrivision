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

export async function deleteReminder(reminder: Reminder): Promise<void> {
  if (reminder.notification_id) await cancelReminder(reminder.notification_id);
  const { error } = await supabase.from('reminders').delete().eq('id', reminder.id);
  if (error) throw error;
}
