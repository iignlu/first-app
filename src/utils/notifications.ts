import { Platform } from 'react-native';

export type ReminderResult = 'scheduled' | 'denied' | 'unsupported' | 'error';

const REMINDER_ID = 'daily-reading-reminder';
const CHANNEL_ID = 'daily-reading';

export const remindersSupported = Platform.OS !== 'web';

// Loaded on first use: expo-notifications has no local scheduling on web
type NotificationsModule = typeof import('expo-notifications');
let loaded: NotificationsModule | null = null;
const getNotifications = (): NotificationsModule => {
  if (!loaded) {
    loaded = require('expo-notifications') as NotificationsModule;
    loaded.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  }
  return loaded;
};

// Runs one change at a time, so quick on/off or time changes always end in the last state chosen
let queue: Promise<unknown> = Promise.resolve();
const enqueue = <T>(task: () => Promise<T>): Promise<T> => {
  const run = queue.then(task);
  queue = run.catch(() => {});
  return run;
};

const cancelReminders = async (exceptId?: string) => {
  const Notifications = getNotifications();
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter(({ identifier }) => identifier !== exceptId)
      .map(({ identifier }) => Notifications.cancelScheduledNotificationAsync(identifier))
  );
};

const schedule = async (time: string) => {
  const Notifications = getNotifications();
  const [hour, minute] = time.split(':').map(Number);
  // Reusing the identifier replaces the previous reminder
  await Notifications.scheduleNotificationAsync({
    identifier: REMINDER_ID,
    content: {
      title: 'وقت القراءة 📖',
      body: 'حان موعد وردك اليومي من سورة البقرة.',
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: CHANNEL_ID,
    },
  });
  // Reminders left by older versions of the app used random identifiers
  await cancelReminders(REMINDER_ID);
};

const ensureChannel = async () => {
  if (Platform.OS !== 'android') return;
  const Notifications = getNotifications();
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'تذكير القراءة اليومي',
    importance: Notifications.AndroidImportance.HIGH,
  });
};

/** Schedules the daily reminder. Asks for permission, so call it only from a user action. */
export const enableDailyReminder = (time: string): Promise<ReminderResult> =>
  enqueue(async () => {
    if (!remindersSupported) return 'unsupported';
    try {
      const Notifications = getNotifications();
      await ensureChannel(); // Android 13+ shows the permission prompt only once a channel exists
      let permission = await Notifications.getPermissionsAsync();
      if (!permission.granted && permission.canAskAgain) {
        permission = await Notifications.requestPermissionsAsync();
      }
      if (!permission.granted) return 'denied';
      await schedule(time);
      return 'scheduled';
    } catch (e) {
      console.warn('Failed to schedule the daily reminder:', e);
      return 'error';
    }
  });

/** Returns false if the reminder could not be cancelled. */
export const disableDailyReminder = (): Promise<boolean> =>
  enqueue(async () => {
    if (!remindersSupported) return true;
    try {
      await cancelReminders();
      return true;
    } catch (e) {
      console.warn('Failed to cancel the daily reminder:', e);
      return false;
    }
  });

/** Whether the system currently allows notifications. Never prompts. */
export const hasNotificationPermission = async (): Promise<boolean> => {
  if (!remindersSupported) return false;
  try {
    return (await getNotifications().getPermissionsAsync()).granted;
  } catch {
    return false;
  }
};

/** Brings the scheduled reminder in line with the saved settings. Never prompts. */
export const syncDailyReminder = (getSettings: () => { enabled: boolean; time: string }): Promise<void> =>
  enqueue(async () => {
    if (!remindersSupported) return;
    try {
      const { enabled, time } = getSettings();
      if (!enabled) {
        await cancelReminders();
      } else if ((await getNotifications().getPermissionsAsync()).granted) {
        await ensureChannel();
        await schedule(time);
      }
    } catch (e) {
      console.warn('Failed to sync the daily reminder:', e);
    }
  });
