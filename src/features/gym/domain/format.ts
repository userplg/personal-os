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

// Number parsing is shared with other modules; re-exported here for existing callers.
export { formatInputNumber, parseDecimal, parseWholeNumber } from '@/core/lib/numbers';
