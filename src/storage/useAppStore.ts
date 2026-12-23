import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { FIRST_PAGE, LAST_PAGE, TOTAL_PAGES } from '../data/quran';
import { localDateKey } from '../utils/date';
import { recordReading } from '../utils/streak';

// Web-safe storage engine using browser-native localStorage
const webStorage = {
  getItem: (name: string) => {
    try {
      return localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name: string, value: string) => {
    try {
      localStorage.setItem(name, value);
    } catch {}
  },
  removeItem: (name: string) => {
    try {
      localStorage.removeItem(name);
    } catch {}
  }
};

export const storageEngine = Platform.OS === 'web' ? webStorage : AsyncStorage;

export type ThemeMode = 'system' | 'light' | 'dark';

interface AppState {
  userName: string; // User's customized name
  currentPage: number; // Current page being read (2 to 49 for Surah Al-Baqarah)
  completedPages: number[]; // List of all completed page numbers
  dailyPagesRead: Record<string, number[]>; // Maps date strings (YYYY-MM-DD, local time) to arrays of completed pages
  bookmarks: number[]; // Page numbers that are bookmarked
  fontSize: number;
  themeMode: ThemeMode;
  notificationsEnabled: boolean;
  reminderTime: string; // HH:mm format
  streakDays: number;
  lastReadDate: string | null; // YYYY-MM-DD of the last reading, local time
  completionDates: string[]; // Days on which the whole surah was completed
  celebrationDismissed: boolean; // The completion message was closed without starting over
  
  // Actions
  setUserName: (name: string) => void;
  setCurrentPage: (page: number) => void;
  markPageAsRead: (page: number) => void;
  unmarkPageAsRead: (page: number) => void;
  toggleBookmark: (page: number) => void;
  setFontSize: (size: number) => void;
  setThemeMode: (mode: ThemeMode) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  setReminderTime: (time: string) => void;
  setCelebrationDismissed: (dismissed: boolean) => void;
  startNewJourney: () => void;
  resetProgress: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      userName: 'صديقي',
      currentPage: 2,
      completedPages: [],
      dailyPagesRead: {},
      bookmarks: [],
      fontSize: 24,
      themeMode: 'system',
      notificationsEnabled: false,
      reminderTime: '08:00',
      streakDays: 0,
      lastReadDate: null,
      completionDates: [],
      celebrationDismissed: false,

      setUserName: (name) => set({ userName: name.trim() || 'صديقي' }),

      setCurrentPage: (page) => {
        if (page >= FIRST_PAGE && page <= LAST_PAGE) {
          set({ currentPage: page });
        }
      },
      
      markPageAsRead: (pageNumber) => {
        const { completedPages, dailyPagesRead, streakDays, lastReadDate, completionDates } = get();
        const now = new Date();
        
        // 1. Add to completedPages if not already there
        const updatedCompleted = completedPages.includes(pageNumber)
          ? completedPages
          : [...completedPages, pageNumber].sort((a, b) => a - b);

        // 2. Add to dailyPagesRead
        const today = localDateKey(now);
        const todayRead = dailyPagesRead[today] || [];
        const updatedTodayRead = todayRead.includes(pageNumber)
          ? todayRead
          : [...todayRead, pageNumber];
          
        const updatedDailyPagesRead = {
          ...dailyPagesRead,
          [today]: updatedTodayRead
        };

        // 3. Streak calculation
        const streak = recordReading({ streakDays, lastReadDate }, now);

        // Record the day the surah was completed
        const justFinished = completedPages.length < TOTAL_PAGES && updatedCompleted.length === TOTAL_PAGES;

        // 4. Auto advance currentPage if it matches the current page
        let nextCurrentPage = get().currentPage;
        if (pageNumber === get().currentPage && pageNumber < LAST_PAGE) {
          nextCurrentPage = pageNumber + 1;
        }

        set({
          completedPages: updatedCompleted,
          dailyPagesRead: updatedDailyPagesRead,
          ...streak,
          currentPage: nextCurrentPage,
          ...(justFinished && {
            completionDates: [...completionDates, today],
            celebrationDismissed: false,
          }),
        });
      },

      unmarkPageAsRead: (pageNumber) => {
        const { completedPages, dailyPagesRead, completionDates } = get();
        if (!completedPages.includes(pageNumber)) return;

        // Only undo the latest reading, so days from earlier journeys stay in the history
        const updatedDailyPagesRead = { ...dailyPagesRead };
        const lastDate = Object.keys(dailyPagesRead)
          .filter((date) => dailyPagesRead[date].includes(pageNumber))
          .sort()
          .pop();
        if (lastDate) {
          const remaining = dailyPagesRead[lastDate].filter((p) => p !== pageNumber);
          if (remaining.length > 0) {
            updatedDailyPagesRead[lastDate] = remaining;
          } else {
            delete updatedDailyPagesRead[lastDate];
          }
        }

        const wasFinished = completedPages.length === TOTAL_PAGES;
        set({
          completedPages: completedPages.filter((p) => p !== pageNumber),
          dailyPagesRead: updatedDailyPagesRead,
          ...(wasFinished && { completionDates: completionDates.slice(0, -1) }),
        });
      },
      
      toggleBookmark: (pageNumber) => {
        const { bookmarks } = get();
        if (bookmarks.includes(pageNumber)) {
          set({ bookmarks: bookmarks.filter((p) => p !== pageNumber) });
        } else {
          set({ bookmarks: [...bookmarks, pageNumber].sort((a, b) => a - b) });
        }
      },

      setFontSize: (size) => set({ fontSize: size }),
      setThemeMode: (mode) => set({ themeMode: mode }),
      setNotificationsEnabled: (enabled) => set({ notificationsEnabled: enabled }),
      setReminderTime: (time) => set({ reminderTime: time }),

      setCelebrationDismissed: (dismissed) => set({ celebrationDismissed: dismissed }),

      // New round of the surah: keeps the streak, reading history and completion dates
      startNewJourney: () => set({
        currentPage: FIRST_PAGE,
        completedPages: [],
        bookmarks: [],
        celebrationDismissed: false,
      }),

      // Full wipe from settings
      resetProgress: () => set({ 
        currentPage: FIRST_PAGE, 
        completedPages: [], 
        dailyPagesRead: {}, 
        bookmarks: [], 
        streakDays: 0, 
        lastReadDate: null,
        completionDates: [],
        celebrationDismissed: false,
      }),
    }),
    {
      name: 'al-baqara-page-storage-v2',
      storage: createJSONStorage(() => storageEngine),
      version: 1,
      migrate: (persisted: any, version) => {
        if (version >= 1) return persisted;
        const { isDarkMode, ...rest } = persisted ?? {};
        return {
          ...rest,
          themeMode: isDarkMode ? 'dark' : 'system',
          // Was stored as true by default although no reminder was ever scheduled
          notificationsEnabled: false,
        };
      },
    }
  )
);
