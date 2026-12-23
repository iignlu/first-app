import { localDateKey, shiftDateKey } from '../src/utils/date';
import { activeStreak, recordReading } from '../src/utils/streak';

const riyadh = (dateTime: string) => new Date(`${dateTime}+03:00`);
const NEW_USER = { streakDays: 0, lastReadDate: null };

test('tests run in Saudi time', () => {
  expect(new Date().getTimezoneOffset()).toBe(-180);
});

describe('local day', () => {
  test('changes at midnight in Saudi Arabia, not at midnight UTC', () => {
    expect(localDateKey(riyadh('2026-12-22T23:59:59'))).toBe('2026-12-22');
    expect(localDateKey(riyadh('2026-12-23T00:00:00'))).toBe('2026-12-23');
    expect(localDateKey(riyadh('2026-12-23T02:59:00'))).toBe('2026-12-23');
  });

  test('shifts across months and years', () => {
    expect(shiftDateKey('2027-01-01', -1)).toBe('2026-12-31');
    expect(shiftDateKey('2028-02-28', 1)).toBe('2028-02-29');
  });
});

describe('recordReading', () => {
  test('starts at 1', () => {
    expect(recordReading(NEW_USER, riyadh('2026-12-22T20:00:00'))).toEqual({
      streakDays: 1,
      lastReadDate: '2026-12-22',
    });
  });

  test('reading before and then after midnight counts two days', () => {
    const before = recordReading(NEW_USER, riyadh('2026-12-22T23:50:00'));
    const after = recordReading(before, riyadh('2026-12-23T00:10:00'));
    expect(after).toEqual({ streakDays: 2, lastReadDate: '2026-12-23' });
  });

  test('reading after midnight and again that evening counts one day', () => {
    const night = recordReading(NEW_USER, riyadh('2026-12-23T01:30:00'));
    expect(recordReading(night, riyadh('2026-12-23T21:00:00')).streakDays).toBe(1);
  });

  test('two consecutive days, the first one read after midnight', () => {
    const first = recordReading(NEW_USER, riyadh('2026-12-21T01:30:00'));
    expect(recordReading(first, riyadh('2026-12-22T20:00:00')).streakDays).toBe(2);
  });

  test('restarts at 1 after a missed day', () => {
    const state = { streakDays: 9, lastReadDate: '2026-12-20' };
    expect(recordReading(state, riyadh('2026-12-22T08:00:00')).streakDays).toBe(1);
  });

  test('keeps the streak when travelling west moves the calendar back a day', () => {
    const state = { streakDays: 9, lastReadDate: '2026-12-23' };
    expect(recordReading(state, riyadh('2026-12-22T20:00:00')).streakDays).toBe(9);
  });
});

describe('activeStreak', () => {
  const state = { streakDays: 5, lastReadDate: '2026-12-21' };

  test('stays until a full day is missed', () => {
    expect(activeStreak(state, '2026-12-21')).toBe(5);
    expect(activeStreak(state, '2026-12-22')).toBe(5);
    expect(activeStreak(state, '2026-12-23')).toBe(0);
  });

  test('is zero for a new user', () => {
    expect(activeStreak(NEW_USER, '2026-12-22')).toBe(0);
  });
});
