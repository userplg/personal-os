/**
 * Two kinds of time are stored (see docs/03-database-design.md):
 * - Instants: when something happened, as Unix milliseconds (UTC).
 * - Local dates: a calendar day in the user's time zone, as 'YYYY-MM-DD'.
 * A habit done on "Tuesday" must stay on Tuesday, even after travelling.
 */

/** A calendar day in local time, formatted 'YYYY-MM-DD'. */
export type LocalDate = string;

export type WeekStart = 'monday' | 'sunday';

const LOCAL_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** Returns the local calendar date of an instant (default: now). Day boundary is midnight. */
export function toLocalDate(instant: Date | number = Date.now()): LocalDate {
  const date = typeof instant === 'number' ? new Date(instant) : instant;
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function isLocalDate(value: string): value is LocalDate {
  if (!LOCAL_DATE_PATTERN.test(value)) return false;
  const date = parseLocalDate(value);
  return toLocalDate(date) === value;
}

/** Parses 'YYYY-MM-DD' into a Date at local midnight. */
export function parseLocalDate(value: LocalDate): Date {
  const [year, month, day] = value.split('-').map(Number) as [number, number, number];
  return new Date(year, month - 1, day);
}

/** Adds (or subtracts) whole days to a local date, independent of DST changes. */
export function addDays(value: LocalDate, days: number): LocalDate {
  const date = parseLocalDate(value);
  date.setDate(date.getDate() + days);
  return toLocalDate(date);
}

/** Returns the first day of the week containing `value`. */
export function startOfWeek(value: LocalDate, weekStart: WeekStart): LocalDate {
  const dayOfWeek = parseLocalDate(value).getDay(); // 0 = Sunday … 6 = Saturday
  const offset = weekStart === 'monday' ? (dayOfWeek + 6) % 7 : dayOfWeek;
  return addDays(value, -offset);
}

const shortDayFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

/** "today", "yesterday", or a short date such as "Mon 24 Nov". */
export function formatRelativeDay(value: LocalDate, today: LocalDate): string {
  if (value === today) return 'today';
  if (value === addDays(today, -1)) return 'yesterday';
  return shortDayFormat.format(parseLocalDate(value));
}
