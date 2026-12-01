import { useEffect } from 'react';

import { planReminders } from '@/lib/reminders.ts';
import { notificationsSupported, syncReminders } from './notifications';
import { useStore } from './store';

/**
 * Keeps scheduled notifications in line with settings and check-ins:
 * logging today cancels tonight's streak saver, changing the time moves the daily reminder.
 */
export function ReminderSync() {
  const { ready, profile, reminders, checkInList } = useStore();

  useEffect(() => {
    if (!ready || !notificationsSupported) return;
    const specs = profile ? planReminders(reminders, checkInList, new Date()) : [];
    syncReminders(specs).catch(() => {});
  }, [ready, profile, reminders, checkInList]);

  return null;
}
