import AsyncStorage from '@react-native-async-storage/async-storage';
import { ADHKAR_DATA } from '../src/data/adhkar';
import { FIRST_PAGE, LAST_PAGE } from '../src/data/quran';
import { countsForDay, useAdhkarStore } from '../src/storage/useAdhkarStore';
import { useAppStore } from '../src/storage/useAppStore';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

const at = (dateTime: string) => jest.setSystemTime(new Date(`${dateTime}+03:00`));
const store = () => useAppStore.getState();
const ALL_BUT_LAST = Array.from({ length: LAST_PAGE - FIRST_PAGE }, (_, i) => FIRST_PAGE + i);

beforeEach(() => {
  jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
  at('2026-12-22T20:00:00');
  store().resetProgress();
  useAdhkarStore.setState({ date: null, counts: {} });
});

afterEach(() => jest.useRealTimers());

describe('completing the surah', () => {
  beforeEach(() => {
    useAppStore.setState({
      currentPage: LAST_PAGE,
      completedPages: ALL_BUT_LAST,
      dailyPagesRead: { '2026-12-21': ALL_BUT_LAST },
      bookmarks: [5],
      streakDays: 30,
      lastReadDate: '2026-12-21',
    });
    store().markPageAsRead(LAST_PAGE);
  });

  test('extends the streak and records the date', () => {
    expect(store()).toMatchObject({ streakDays: 31, completionDates: ['2026-12-22'], celebrationDismissed: false });
  });

  test('closing the celebration changes nothing else', () => {
    const { celebrationDismissed, ...before } = store();
    store().setCelebrationDismissed(true);
    expect(store()).toMatchObject({ ...before, celebrationDismissed: true });
  });

  test('a new journey clears progress and bookmarks only', () => {
    const history = store().dailyPagesRead;
    store().startNewJourney();
    expect(store()).toMatchObject({
      currentPage: FIRST_PAGE,
      completedPages: [],
      bookmarks: [],
      streakDays: 31,
      lastReadDate: '2026-12-22',
      completionDates: ['2026-12-22'],
      dailyPagesRead: history,
    });
    at('2026-12-23T00:30:00');
    store().markPageAsRead(FIRST_PAGE);
    expect(store().streakDays).toBe(32);
  });

  test('undoing a page in a new journey keeps the earlier history', () => {
    store().startNewJourney();
    store().markPageAsRead(FIRST_PAGE);
    store().unmarkPageAsRead(FIRST_PAGE);
    expect(store().dailyPagesRead['2026-12-21']).toEqual(ALL_BUT_LAST);
    expect(store().dailyPagesRead['2026-12-22']).toEqual([LAST_PAGE]);
  });

  test('undoing the last page withdraws the completion', () => {
    store().unmarkPageAsRead(LAST_PAGE);
    expect(store().completionDates).toEqual([]);
  });
});

test('data saved by the previous version is kept and migrated', async () => {
  await AsyncStorage.setItem(
    'al-baqara-page-storage-v2',
    JSON.stringify({
      version: 0,
      state: { currentPage: 12, completedPages: [2, 3], bookmarks: [7], streakDays: 4, isDarkMode: true, notificationsEnabled: true },
    })
  );
  await useAppStore.persist.rehydrate();
  expect(store()).toMatchObject({
    currentPage: 12,
    completedPages: [2, 3],
    bookmarks: [7],
    streakDays: 4,
    themeMode: 'dark',
    notificationsEnabled: false,
  });
});

describe('adhkar counters', () => {
  const zikr = ADHKAR_DATA.find(({ id }) => id === 'e3')!; // three times
  const count = (day: string) => countsForDay(useAdhkarStore.getState(), day)[zikr.id] ?? 0;

  test('stop at the required count and can be reset', () => {
    for (let i = 0; i < 5; i++) useAdhkarStore.getState().increment(zikr);
    expect(count('2026-12-22')).toBe(3);
    useAdhkarStore.getState().reset([zikr.id]);
    expect(count('2026-12-22')).toBe(0);
  });

  test('survive a restart on the same day', async () => {
    useAdhkarStore.getState().increment(zikr);
    await Promise.resolve();
    const saved = await AsyncStorage.getItem('al-baqara-adhkar-storage');
    useAdhkarStore.setState({ date: null, counts: {} });
    await AsyncStorage.setItem('al-baqara-adhkar-storage', saved!);
    await useAdhkarStore.persist.rehydrate();
    expect(count('2026-12-22')).toBe(1);
  });

  test('start over on a new local day', () => {
    useAdhkarStore.getState().increment(zikr);
    at('2026-12-23T00:05:00');
    expect(count('2026-12-23')).toBe(0);
    useAdhkarStore.getState().increment(zikr);
    expect(count('2026-12-23')).toBe(1);
  });
});
