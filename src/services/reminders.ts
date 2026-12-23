import { supabase } from '@/src/services/supabase';
import {
  cancelReminder,
  ensureNotificationPermissions,
  getScheduledReminderIds,
  hasNotificationPermission,
  scheduleLocalReminder,
} from '@/src/services/notifications';
import { useAuthStore } from '@/src/store/authStore';
import { useSettingsStore } from '@/src/store/settingsStore';
import type { Reminder, ReminderRecurrence } from '@/src/types/database';

export type ReminderKind = 'inspect' | 'water' | 'rescan' | 'care';

export type ReminderInput = {
  title: string;
  body: string;
  when: Date;
  recurrence: ReminderRecurrence;
  plantId?: string | null;
};

/** Notification id a reminder gets on every phone where it is restored or edited. */
export function localReminderId(reminderId: string): string {
  return `reminder-${reminderId}`;
}

/** True when this reminder will ring on this phone. */
export function isScheduledHere(reminder: Reminder, scheduledIds: ReadonlySet<string>): boolean {
  return (
    scheduledIds.has(localReminderId(reminder.id)) ||
    (reminder.notification_id !== null && scheduledIds.has(reminder.notification_id))
  );
}

/** A new reminder is on the phone before it is in the database; see restoreReminders. */
let pendingCreates = 0;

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
  pendingCreates += 1;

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
    pendingCreates -= 1;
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
  await cancelOnThisPhone(reminder);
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

async function cancelOnThisPhone(reminder: Reminder): Promise<void> {
  if (reminder.notification_id) await cancelReminder(reminder.notification_id);
  await cancelReminder(localReminderId(reminder.id));
}

/** Changes a saved reminder and its notification on this phone. */
export async function updateReminder(
  userId: string,
  reminder: Reminder,
  input: ReminderInput,
): Promise<void> {
  const ensureCurrentAccount = () => {
    if (useAuthStore.getState().user?.id !== userId) throw new Error('errors.sessionExpired');
  };
  ensureCurrentAccount();
  if (!(await ensureNotificationPermissions())) throw new Error('errors.notificationsDenied');
  ensureCurrentAccount();

  const identifier = localReminderId(reminder.id);
  const { error } = await supabase
    .from('reminders')
    .update({
      plant_id: input.plantId ?? null,
      title: input.title,
      body: input.body,
      due_at: input.when.toISOString(),
      recurrence: input.recurrence,
      notification_id: identifier,
    })
    .eq('id', reminder.id);
  if (error) throw error;

  if (reminder.notification_id && reminder.notification_id !== identifier) {
    await cancelReminder(reminder.notification_id);
  }
  await scheduleLocalReminder({ ownerId: userId, ...input, identifier }, ensureCurrentAccount);
}

/**
 * Makes the notifications on this phone match the account's saved reminders:
 * missing ones are scheduled, and ones deleted on another phone are removed.
 * Never asks for permission.
 */
export async function restoreReminders(userId: string, now: number = Date.now()): Promise<void> {
  if (!(await hasNotificationPermission())) return;
  const canRemove = pendingCreates === 0;
  const scheduled = new Set(await getScheduledReminderIds(userId));
  const reminders = await listReminders(userId);

  const ensureCurrent = () => {
    if (useAuthStore.getState().user?.id !== userId || !useSettingsStore.getState().notificationsEnabled) {
      throw new Error('errors.sessionExpired');
    }
  };
  const keep = new Set<string>();
  for (const reminder of reminders) {
    const identifier = localReminderId(reminder.id);
    if (reminder.notification_id !== identifier && reminder.notification_id && scheduled.has(reminder.notification_id)) {
      keep.add(reminder.notification_id);
      continue;
    }
    const when = new Date(reminder.due_at);
    if (reminder.recurrence === 'none' && when.getTime() <= now) continue;
    keep.add(identifier);
    ensureCurrent();
    const id = await scheduleLocalReminder(
      {
        ownerId: userId,
        title: reminder.title,
        body: reminder.body ?? '',
        when,
        recurrence: reminder.recurrence,
        identifier,
      },
      ensureCurrent,
    );
    try {
      ensureCurrent();
    } catch (error) {
      // Signed out or switched off while the phone was scheduling it.
      if (id) await cancelReminder(id);
      throw error;
    }
  }
  if (!canRemove) return;
  for (const id of scheduled) {
    if (!keep.has(id)) await cancelReminder(id);
  }
}

export async function deleteReminder(reminder: Reminder): Promise<void> {
  const { error } = await supabase.from('reminders').delete().eq('id', reminder.id);
  if (error) throw error;
  await cancelOnThisPhone(reminder);
}
