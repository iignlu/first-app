/** Calendar day (YYYY-MM-DD) in the device's local time zone. */
export const localDateKey = (date: Date = new Date()): string => {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

/** Moves a date key by whole calendar days. Noon keeps it clear of DST changes. */
export const shiftDateKey = (key: string, days: number): string => {
  const [year, month, day] = key.split('-').map(Number);
  return localDateKey(new Date(year, month - 1, day + days, 12));
};
