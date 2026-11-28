import { describe, expect, it } from 'vitest';
import {
  computePersonalRecords,
  defaultWorkoutName,
  estimateOneRepMax,
  findNewRecords,
  formatClock,
  formatDuration,
  formatInputNumber,
  hasRequiredValues,
  parseDecimal,
  parseWholeNumber,
  totalVolumeKg,
  type SetLike,
} from '.';

function set(
  weightKg: number | null,
  reps: number | null,
  overrides: Partial<SetLike> = {},
): SetLike {
  return { setType: 'working', weightKg, reps, durationS: null, completedAt: 1, ...overrides };
}

describe('estimateOneRepMax', () => {
  it('uses the Epley formula', () => {
    expect(estimateOneRepMax(100, 5)).toBeCloseTo(116.667, 3);
    expect(estimateOneRepMax(60, 10)).toBeCloseTo(80, 6);
  });

  it('treats a single rep as the 1RM', () => {
    expect(estimateOneRepMax(140, 1)).toBe(140);
  });

  it('returns null when an estimate is not meaningful', () => {
    expect(estimateOneRepMax(null, 5)).toBeNull();
    expect(estimateOneRepMax(100, 0)).toBeNull();
    expect(estimateOneRepMax(0, 5)).toBeNull();
    expect(estimateOneRepMax(50, 20)).toBeNull();
  });
});

describe('totalVolumeKg', () => {
  it('sums completed working sets only', () => {
    const sets = [
      set(60, 10),
      set(100, 5),
      set(40, 10, { setType: 'warmup' }),
      set(100, 5, { completedAt: null }),
    ];
    expect(totalVolumeKg(sets)).toBe(1100);
  });
});

describe('hasRequiredValues', () => {
  it('depends on the tracking type', () => {
    expect(hasRequiredValues(set(60, 8), 'weight_reps')).toBe(true);
    expect(hasRequiredValues(set(null, 8), 'weight_reps')).toBe(false);
    expect(hasRequiredValues(set(0, 8), 'weight_reps')).toBe(true); // empty bar / assisted
    expect(hasRequiredValues(set(null, 12), 'reps')).toBe(true);
    expect(hasRequiredValues(set(null, null, { durationS: 60 }), 'time')).toBe(true);
    expect(hasRequiredValues(set(null, null), 'time')).toBe(false);
  });
});

describe('personal records', () => {
  it('finds the best values across history', () => {
    const records = computePersonalRecords([set(100, 5), set(110, 2), set(80, 12)]);
    expect(records.heaviest?.value).toBe(110);
    expect(records.reps?.value).toBe(12);
    // 100×5 → 116.7; 110×2 → 117.3; 80×12 → 112
    expect(records.oneRepMax?.value).toBeCloseTo(117.333, 3);
    expect(records.oneRepMax?.weightKg).toBe(110);
  });

  it('ignores warm-ups and unfinished sets', () => {
    const records = computePersonalRecords([
      set(200, 1, { setType: 'warmup' }),
      set(200, 1, { completedAt: null }),
    ]);
    expect(records).toEqual({});
  });

  it('reports records beaten in a session', () => {
    const previous = [set(100, 5), set(100, 6)];
    const session = [set(105, 5), set(90, 6)];
    const beaten = findNewRecords(previous, session);
    expect(beaten.heaviest?.value).toBe(105);
    expect(beaten.oneRepMax?.value).toBeCloseTo(122.5, 3);
    expect(beaten.reps).toBeUndefined(); // 6 reps only equals the old best
  });

  it('reports nothing for a first-ever session', () => {
    expect(findNewRecords([], [set(100, 5)])).toEqual({});
  });
});

describe('formatting and parsing', () => {
  it('names workouts by time of day', () => {
    expect(defaultWorkoutName(new Date(2026, 0, 1, 7))).toBe('Morning workout');
    expect(defaultWorkoutName(new Date(2026, 0, 1, 13))).toBe('Afternoon workout');
    expect(defaultWorkoutName(new Date(2026, 0, 1, 18))).toBe('Evening workout');
    expect(defaultWorkoutName(new Date(2026, 0, 1, 23))).toBe('Night workout');
  });

  it('formats durations and clocks', () => {
    expect(formatDuration(45 * 60_000 + 59_000)).toBe('45 min');
    expect(formatDuration(65 * 60_000)).toBe('1 h 05 min');
    expect(formatClock(5)).toBe('0:05');
    expect(formatClock(90)).toBe('1:30');
    expect(formatClock(3723)).toBe('1:02:03');
  });

  it('parses decimals with dot or comma', () => {
    expect(parseDecimal('62.5')).toBe(62.5);
    expect(parseDecimal('62,5')).toBe(62.5);
    expect(parseDecimal('.5')).toBe(0.5);
    expect(parseDecimal('60.')).toBe(60);
    expect(parseDecimal('')).toBeNull();
    expect(parseDecimal('abc')).toBeNull();
    expect(parseDecimal('-5')).toBeNull();
  });

  it('parses whole numbers', () => {
    expect(parseWholeNumber('8')).toBe(8);
    expect(parseWholeNumber('8.5')).toBeNull();
    expect(parseWholeNumber('')).toBeNull();
  });

  it('formats numbers for inputs', () => {
    expect(formatInputNumber(102.5)).toBe('102.5');
    expect(formatInputNumber(100)).toBe('100');
    expect(formatInputNumber(220.46226)).toBe('220.46');
    expect(formatInputNumber(null)).toBe('');
  });
});
