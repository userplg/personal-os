import { addDays, parseLocalDate, type LocalDate } from '@/core/lib/dates';

/** The 7 calendar days of a week, starting on `weekStart`. */
export function weekDates(weekStart: LocalDate): LocalDate[] {
  return Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
}

const dayMonth = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const dayOnly = new Intl.DateTimeFormat('en-GB', { day: 'numeric' });

/** "24 – 30 Nov", or "28 Nov – 4 Dec" across months. */
export function weekRangeLabel(weekStart: LocalDate): string {
  const start = parseLocalDate(weekStart);
  const end = parseLocalDate(addDays(weekStart, 6));
  const sameMonth = start.getMonth() === end.getMonth();
  return `${sameMonth ? dayOnly.format(start) : dayMonth.format(start)} – ${dayMonth.format(end)}`;
}

/** Cooking time label: "25 min", "1 h 10 min"; null when unknown. */
export function formatMinutes(minutes: number | null): string | null {
  if (minutes === null || minutes <= 0) return null;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

/** Normalises an ingredient name for duplicate detection. */
export function ingredientKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Tidies an ingredient name for display: trimmed, single spaces, capital first letter. */
export function tidyIngredientName(name: string): string {
  const cleaned = name.trim().replace(/\s+/g, ' ');
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}
