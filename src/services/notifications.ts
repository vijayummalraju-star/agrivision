import {
  AndroidImportance,
  cancelAllScheduledNotificationsAsync,
  cancelScheduledNotificationAsync,
  getAllScheduledNotificationsAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
  SchedulableTriggerInputTypes,
  type NotificationTriggerInput,
} from 'expo-notifications';
import { Platform } from 'react-native';
import i18n from '@/src/i18n';
import { useAuthStore } from '@/src/store/authStore';
import type { ReminderRecurrence } from '@/src/types/database';

const CHANNEL_ID = 'agrivision-reminders';

setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function hasNotificationPermission(): Promise<boolean> {
  const current = await getPermissionsAsync();
  return current.granted;
}

/** Asks for permission only when the user turns reminders on or creates one. */
export async function ensureNotificationPermissions(): Promise<boolean> {
  const current = await getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const requested = await requestPermissionsAsync();
  return requested.granted;
}

export function buildTrigger(when: Date, recurrence: ReminderRecurrence): NotificationTriggerInput {
  const channelId = Platform.OS === 'android' ? CHANNEL_ID : undefined;
  if (recurrence === 'daily') {
    return {
      type: SchedulableTriggerInputTypes.DAILY,
      hour: when.getHours(),
      minute: when.getMinutes(),
      channelId,
    };
  }
  if (recurrence === 'weekly') {
    return {
      type: SchedulableTriggerInputTypes.WEEKLY,
      // expo-notifications counts weekdays from 1 (Sunday) to 7 (Saturday).
      weekday: when.getDay() + 1,
      hour: when.getHours(),
      minute: when.getMinutes(),
      channelId,
    };
  }
  return { type: SchedulableTriggerInputTypes.DATE, date: when, channelId };
}

/**
 * Schedules a reminder on this device. Returns null when the user has not
 * allowed notifications. Reminders are local: they do not monitor the plant.
 */
export async function scheduleLocalReminder(params: {
  ownerId: string;
  title: string;
  body: string;
  when: Date;
  recurrence: ReminderRecurrence;
  /** Scheduling again with the same identifier replaces the earlier notification. */
  identifier?: string;
}, ensureCurrentAccount: () => void): Promise<string | null> {
  const allowed = await ensureNotificationPermissions();
  if (!allowed) return null;

  if (Platform.OS === 'android') {
    await setNotificationChannelAsync(CHANNEL_ID, {
      name: i18n.t('reminders.channelName'),
      importance: AndroidImportance.DEFAULT,
    });
  }

  ensureCurrentAccount();
  return scheduleNotificationAsync({
    ...(params.identifier ? { identifier: params.identifier } : {}),
    content: { title: params.title, body: params.body, data: { reminderOwnerId: params.ownerId } },
    trigger: buildTrigger(params.when, params.recurrence),
  });
}

export async function cancelReminder(notificationId: string): Promise<void> {
  try {
    await cancelScheduledNotificationAsync(notificationId);
  } catch {
    // Already delivered or cancelled.
  }
}

/**
 * Ids of the notifications still scheduled on this device. A saved reminder
 * whose id is missing here will not ring (other phone, reinstall, sign-out).
 */
export async function getScheduledReminderIds(ownerId: string): Promise<string[]> {
  try {
    const scheduled = await getAllScheduledNotificationsAsync();
    if (useAuthStore.getState().user?.id !== ownerId) return [];
    return scheduled
      .filter((request) => request.content.data?.reminderOwnerId === ownerId)
      .map((request) => request.identifier);
  } catch {
    return [];
  }
}

/** Removes reminders for the departing account and legacy reminders with no owner tag. */
export async function cleanUpReminderOwnership(departingUserId?: string): Promise<void> {
  try {
    const scheduled = await getAllScheduledNotificationsAsync();
    const activeUserId = useAuthStore.getState().user?.id;
    await Promise.all(
      scheduled
        .filter((request) => {
          const ownerId = request.content.data?.reminderOwnerId;
          return !ownerId || ownerId === departingUserId || ownerId !== activeUserId;
        })
        .map((request) => cancelReminder(request.identifier)),
    );
  } catch {
    // Native scheduling may be temporarily unavailable. Startup retries reconciliation.
  }
}

export async function cancelAllReminders(): Promise<void> {
  try {
    await cancelAllScheduledNotificationsAsync();
  } catch {
    // Nothing scheduled.
  }
}
