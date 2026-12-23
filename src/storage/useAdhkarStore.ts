import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { Zikr } from '../data/adhkar';
import { localDateKey } from '../utils/date';
import { storageEngine } from './useAppStore';

interface AdhkarState {
  date: string | null; // Local day the counts belong to
  counts: Record<string, number>;
  increment: (zikr: Zikr) => void;
  reset: (ids: string[]) => void;
}

const NO_COUNTS: Record<string, number> = {};

/** Counts start over every local day. */
export const countsForDay = (state: Pick<AdhkarState, 'date' | 'counts'>, day: string) =>
  state.date === day ? state.counts : NO_COUNTS;

export const useAdhkarStore = create<AdhkarState>()(
  persist(
    (set, get) => ({
      date: null,
      counts: {},

      increment: ({ id, count }) => {
        const today = localDateKey();
        const counts = countsForDay(get(), today);
        const current = counts[id] ?? 0;
        if (current < count) {
          set({ date: today, counts: { ...counts, [id]: current + 1 } });
        }
      },

      reset: (ids) => {
        const today = localDateKey();
        const counts = { ...countsForDay(get(), today) };
        ids.forEach((id) => delete counts[id]);
        set({ date: today, counts });
      },
    }),
    {
      name: 'al-baqara-adhkar-storage',
      storage: createJSONStorage(() => storageEngine),
      version: 1,
    }
  )
);
