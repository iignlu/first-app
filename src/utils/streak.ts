import { localDateKey, shiftDateKey } from './date';

export interface StreakState {
  streakDays: number;
  lastReadDate: string | null;
}

/** Streak after completing a page at `now`. Days are local calendar days. */
export const recordReading = (
  { streakDays, lastReadDate }: StreakState,
  now: Date = new Date()
): StreakState => {
  const today = localDateKey(now);
  let next = 1;

  if (lastReadDate === today || lastReadDate === shiftDateKey(today, 1)) {
    // Already counted. "Tomorrow" happens after travelling west across time zones.
    next = Math.max(streakDays, 1);
  } else if (lastReadDate === shiftDateKey(today, -1)) {
    next = streakDays + 1;
  }

  return { streakDays: next, lastReadDate: today };
};

/** Streak to display on `today`: zero once a full day has been missed. */
export const activeStreak = ({ streakDays, lastReadDate }: StreakState, today: string): number => {
  if (!lastReadDate || lastReadDate < shiftDateKey(today, -1)) return 0;
  return streakDays;
};
