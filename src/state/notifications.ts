import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import type { ReminderSpec } from '@/lib/reminders.ts';

/** Local notifications only exist in the phone app, not the web preview. */
export const notificationsSupported = Platform.OS === 'ios' || Platform.OS === 'android';

const CHANNEL = 'reminders';

if (notificationsSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

/** Asks for permission if needed. Returns whether notifications may be shown. */
export async function ensurePermission(): Promise<boolean> {
  if (!notificationsSupported) return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Reminders',
      importance: AndroidImportance.DEFAULT,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/** Replaces every scheduled notification with `specs`. */
export async function syncReminders(specs: ReminderSpec[]): Promise<void> {
  if (!notificationsSupported) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (specs.length === 0) return;
  const { granted } = await Notifications.getPermissionsAsync();
  if (!granted) return;
  const channelId = Platform.OS === 'android' ? CHANNEL : undefined;
  for (const r of specs) {
    const trigger: Notifications.NotificationTriggerInput =
      r.kind === 'daily'
        ? { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: r.hour, minute: r.minute, channelId }
        : r.kind === 'weekly'
          ? { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: r.weekday, hour: r.hour, minute: r.minute, channelId }
          : { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.date, channelId };
    await Notifications.scheduleNotificationAsync({
      identifier: r.id,
      content: { title: r.title, body: r.body },
      trigger,
    });
  }
}
