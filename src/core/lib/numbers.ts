/** Parsing and formatting numbers typed by the user. */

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
