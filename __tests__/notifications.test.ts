import * as Notifications from 'expo-notifications';
import { disableDailyReminder, enableDailyReminder, syncDailyReminder } from '../src/utils/notifications';

jest.mock('expo-notifications', () => {
  let scheduled: any[] = [];
  return {
    SchedulableTriggerInputTypes: { DAILY: 'daily' },
    AndroidImportance: { HIGH: 6 },
    setNotificationHandler: jest.fn(),
    setNotificationChannelAsync: jest.fn(async () => null),
    getPermissionsAsync: jest.fn(),
    requestPermissionsAsync: jest.fn(),
    getAllScheduledNotificationsAsync: jest.fn(async () => scheduled),
    scheduleNotificationAsync: jest.fn(async (request: any) => {
      scheduled = [...scheduled.filter((n) => n.identifier !== request.identifier), request];
      return request.identifier;
    }),
    cancelScheduledNotificationAsync: jest.fn(async (id: string) => {
      scheduled = scheduled.filter((n) => n.identifier !== id);
    }),
  };
});

const api = jest.mocked(Notifications);
const permission = (granted: boolean, canAskAgain = true) => ({ granted, canAskAgain }) as any;
const times = async () =>
  (await api.getAllScheduledNotificationsAsync()).map(({ trigger }: any) => [trigger.type, trigger.hour, trigger.minute]);

beforeEach(async () => {
  await disableDailyReminder();
  jest.clearAllMocks();
  api.getPermissionsAsync.mockResolvedValue(permission(true));
});

test('asks for permission when enabling, then schedules a daily reminder', async () => {
  api.getPermissionsAsync.mockResolvedValue(permission(false));
  api.requestPermissionsAsync.mockResolvedValue(permission(true));
  expect(await enableDailyReminder('20:05')).toBe('scheduled');
  expect(await times()).toEqual([['daily', 20, 5]]);
});

test('schedules nothing when permission is refused', async () => {
  api.getPermissionsAsync.mockResolvedValue(permission(false));
  api.requestPermissionsAsync.mockResolvedValue(permission(false, false));
  expect(await enableDailyReminder('08:00')).toBe('denied');
  expect(await times()).toEqual([]);
});

test('does not prompt again once the system blocks it', async () => {
  api.getPermissionsAsync.mockResolvedValue(permission(false, false));
  expect(await enableDailyReminder('08:00')).toBe('denied');
  expect(api.requestPermissionsAsync).not.toHaveBeenCalled();
});

test('changing the time replaces the reminder, also when changed quickly', async () => {
  await Promise.all(['08:00', '09:15', '21:30'].map(enableDailyReminder));
  expect(await times()).toEqual([['daily', 21, 30]]);
});

test('turning it off cancels it, including reminders from older versions', async () => {
  await api.scheduleNotificationAsync({ identifier: 'old-random-id', content: {}, trigger: null });
  await enableDailyReminder('08:00');
  expect(await times()).toEqual([['daily', 8, 0]]);
  expect(await disableDailyReminder()).toBe(true);
  expect(await times()).toEqual([]);
});

test('reports a scheduling failure', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  api.scheduleNotificationAsync.mockRejectedValueOnce(new Error('failed'));
  expect(await enableDailyReminder('08:00')).toBe('error');
  warn.mockRestore();
});

test('syncing on launch never prompts', async () => {
  api.getPermissionsAsync.mockResolvedValue(permission(false));
  await syncDailyReminder(() => ({ enabled: true, time: '08:00' }));
  expect(api.requestPermissionsAsync).not.toHaveBeenCalled();
  expect(await times()).toEqual([]);

  api.getPermissionsAsync.mockResolvedValue(permission(true));
  await syncDailyReminder(() => ({ enabled: true, time: '08:00' }));
  expect(await times()).toEqual([['daily', 8, 0]]);
});
