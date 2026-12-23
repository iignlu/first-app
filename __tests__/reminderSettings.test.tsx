import React from 'react';
import { Alert, Linking, Switch } from 'react-native';
import { TimePickerSheet } from '../src/components/TimePickerSheet';
import { SettingsScreen } from '../src/screens/SettingsScreen';
import { useAppStore } from '../src/storage/useAppStore';
import * as reminders from '../src/utils/notifications';

const { act, create } = require('react-test-renderer');

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('@expo/vector-icons', () => ({ Ionicons: 'Ionicons' }));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('../src/utils/notifications', () => ({
  remindersSupported: true,
  enableDailyReminder: jest.fn(),
  disableDailyReminder: jest.fn(async () => true),
  hasNotificationPermission: jest.fn(async () => true),
}));

const api = jest.mocked(reminders);
const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
let screen: any;

const toggle = (value: boolean) => act(async () => screen.root.findByType(Switch).props.onValueChange(value));
const saveTime = (time: string) => act(async () => screen.root.findByType(TimePickerSheet).props.onSave(time));
const settings = () => {
  const { notificationsEnabled, reminderTime } = useAppStore.getState();
  return { notificationsEnabled, reminderTime };
};

beforeEach(async () => {
  jest.clearAllMocks();
  api.enableDailyReminder.mockResolvedValue('scheduled');
  useAppStore.setState({ notificationsEnabled: false, reminderTime: '08:00' });
  await act(async () => {
    screen = create(<SettingsScreen />);
  });
});

afterEach(() => act(async () => screen.unmount()));

test('opening settings does not ask for permission', () => {
  expect(api.enableDailyReminder).not.toHaveBeenCalled();
});

test('turning on, changing the time and turning off', async () => {
  await toggle(true);
  expect(api.enableDailyReminder).toHaveBeenLastCalledWith('08:00');
  await saveTime('21:15');
  expect(api.enableDailyReminder).toHaveBeenLastCalledWith('21:15');
  expect(settings()).toEqual({ notificationsEnabled: true, reminderTime: '21:15' });
  await toggle(false);
  expect(api.disableDailyReminder).toHaveBeenCalled();
  expect(settings().notificationsEnabled).toBe(false);
});

test('changing the time while off only saves it', async () => {
  await saveTime('06:30');
  expect(api.enableDailyReminder).not.toHaveBeenCalled();
  expect(settings()).toEqual({ notificationsEnabled: false, reminderTime: '06:30' });
});

test('a refused permission leaves it off and offers the device settings', async () => {
  const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
  api.enableDailyReminder.mockResolvedValue('denied');
  await toggle(true);
  expect(settings().notificationsEnabled).toBe(false);
  alert.mock.calls[0][2]![1].onPress!();
  expect(openSettings).toHaveBeenCalled();
});
