import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

// Local notifications only. They work in Expo Go: the phone shows or schedules them itself.
// (Real push from a server needs a development build on SDK 58, so Roomie doesn't use it yet.)

// Show the banner even while Roomie is open, which is when housemates' activity arrives.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let permission: Promise<boolean> | null = null;

// Asks once per launch; iOS only shows the system prompt the first time.
export function ensureNotificationPermission() {
  permission ??= (async () => {
    if (Platform.OS === 'web') return false;
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Roomie',
        importance: AndroidImportance.HIGH,
      });
    }
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    return (await Notifications.requestPermissionsAsync()).granted;
  })().catch((e) => {
    console.warn('[roomie] notification permission', e);
    return false;
  });
  return permission;
}

// Shows a notification straight away.
export async function notifyNow(title: string, body: string) {
  if (!(await ensureNotificationPermission())) return;
  await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: null });
}

export type Reminder = { id: string; title: string; body: string; at: Date };

// Replaces every scheduled reminder with this list (Roomie is the only thing scheduling them).
// Reminders in the past are skipped. iOS keeps at most 64 scheduled, so the soonest are kept.
export async function replaceReminders(reminders: Reminder[]) {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!reminders.length || !(await ensureNotificationPermission())) return;
  const upcoming = reminders
    .filter((r) => r.at.getTime() > Date.now())
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, 60);
  for (const r of upcoming) {
    await Notifications.scheduleNotificationAsync({
      identifier: r.id,
      content: { title: r.title, body: r.body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at },
    });
  }
}
