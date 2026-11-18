import {
  AndroidImportance,
  cancelScheduledNotificationAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
  SchedulableTriggerInputTypes,
} from 'expo-notifications';
import { Platform } from 'react-native';

setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function ensureNotificationPermissions(): Promise<boolean> {
  const current = await getPermissionsAsync();
  if (current.granted) return true;
  const requested = await requestPermissionsAsync();
  return requested.granted;
}

export async function scheduleLocalReminder(params: {
  title: string;
  body: string;
  when: Date;
}): Promise<string | null> {
  const allowed = await ensureNotificationPermissions();
  if (!allowed) return null;

  if (Platform.OS === 'android') {
    await setNotificationChannelAsync('agrivision-reminders', {
      name: 'Plant reminders',
      importance: AndroidImportance.DEFAULT,
    });
  }

  const id = await scheduleNotificationAsync({
    content: {
      title: params.title,
      body: params.body,
    },
    trigger: {
      type: SchedulableTriggerInputTypes.DATE,
      date: params.when,
      channelId: Platform.OS === 'android' ? 'agrivision-reminders' : undefined,
    },
  });

  return id;
}

export async function cancelReminder(notificationId: string): Promise<void> {
  await cancelScheduledNotificationAsync(notificationId);
}
