/** Default workout name from the time of day it starts. */
export function defaultWorkoutName(start: Date): string {
  const hour = start.getHours();
  if (hour >= 5 && hour < 12) return 'Morning workout';
  if (hour >= 12 && hour < 17) return 'Afternoon workout';
  if (hour >= 17 && hour < 22) return 'Evening workout';
  return 'Night workout';
}

/** "45 min", "1 h 05 min". Rounds down to whole minutes. */
export function formatDuration(ms: number): string {
  const totalMinutes = Math.max(0, Math.floor(ms / 60_000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} min`;
  return `${hours} h ${String(minutes).padStart(2, '0')} min`;
}

/** Stopwatch style: "0:45", "12:03", "1:02:03". */
export function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const ss = String(s).padStart(2, '0');
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${ss}`;
  return `${m}:${ss}`;
}

/**
 * Parses a number typed by the user. Accepts "62.5" and "62,5" (iOS keyboards
 * in some regions type a comma). Returns null for empty or invalid input.
 */
export function parseDecimal(input: string): number | null {
  const normalised = input.trim().replace(',', '.');
  if (normalised === '') return null;
  if (!/^\d*\.?\d+$|^\d+\.$/.test(normalised)) return null;
  const value = Number(normalised);
  return Number.isFinite(value) ? value : null;
}

/** Parses a whole number (reps, seconds). Returns null for empty or invalid input. */
export function parseWholeNumber(input: string): number | null {
  const trimmed = input.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  return Number(trimmed);
}

/** A number for an input field: up to 2 decimals, no trailing zeros, no grouping. */
export function formatInputNumber(value: number | null): string {
  if (value === null) return '';
  return String(Math.round(value * 100) / 100);
}
