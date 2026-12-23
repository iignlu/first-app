import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { localDateKey } from '../utils/date';

/** Current local day, kept up to date across midnight and when the app returns to the foreground. */
export const useToday = (): string => {
  const [today, setToday] = useState(() => localDateKey());

  useEffect(() => {
    const refresh = () => setToday(localDateKey());
    const timer = setInterval(refresh, 60 * 1000);
    const subscription = AppState.addEventListener('change', refresh);
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  return today;
};
