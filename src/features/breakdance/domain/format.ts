import { addDays, type LocalDate } from '@/core/lib/dates';

/** "45 min", "1 h", "1 h 30 min". */
export function formatMinutes(minutes: number): string {
  const whole = Math.max(0, Math.round(minutes));
  const hours = Math.floor(whole / 60);
  const rest = whole % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

/** Clip length as "0:07" or "1:42". */
export function formatClipLength(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds)) return '';
  const whole = Math.max(0, Math.round(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** "820 KB", "14.2 MB", "1.3 GB". */
export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(1)} GB`;
}

export interface PracticeSummary {
  sessions: number;
  minutes: number;
}

/** Sessions and minutes from `weekStart` for 7 days. */
export function summariseWeek(
  practices: readonly { localDate: LocalDate; durationMinutes: number }[],
  weekStart: LocalDate,
): PracticeSummary {
  const weekEnd = addDays(weekStart, 6);
  const inWeek = practices.filter((p) => p.localDate >= weekStart && p.localDate <= weekEnd);
  return {
    sessions: inWeek.length,
    minutes: inWeek.reduce((sum, p) => sum + p.durationMinutes, 0),
  };
}
