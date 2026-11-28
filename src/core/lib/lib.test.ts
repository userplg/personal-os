import { describe, expect, it } from 'vitest';
import { addDays, isLocalDate, parseLocalDate, startOfWeek, toLocalDate } from './dates';
import { formatBytes } from './format';
import { newId } from './ids';
import { formatMoney, toMinorUnits } from './money';
import { formatWeight, fromKg, kgToLb, lbToKg, toKg } from './units';

describe('ids', () => {
  it('generates unique UUIDv7 ids that sort by creation time', async () => {
    const first = newId();
    await new Promise((resolve) => setTimeout(resolve, 2));
    const second = newId();
    expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(first).not.toBe(second);
    expect([second, first].sort()).toEqual([first, second]);
  });
});

describe('dates', () => {
  it('formats the local calendar date', () => {
    expect(toLocalDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(toLocalDate(new Date(2026, 11, 31, 0, 0))).toBe('2026-12-31');
  });

  it('round-trips parse and format', () => {
    expect(toLocalDate(parseLocalDate('2026-03-29'))).toBe('2026-03-29');
  });

  it('validates local dates', () => {
    expect(isLocalDate('2026-02-28')).toBe(true);
    expect(isLocalDate('2026-02-30')).toBe(false);
    expect(isLocalDate('26-2-3')).toBe(false);
  });

  it('adds days across month, year and DST boundaries', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30'); // UK clocks change on 29 March 2026
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('finds the start of the week for Monday and Sunday starts', () => {
    // 2026-11-28 is a Saturday.
    expect(startOfWeek('2026-11-28', 'monday')).toBe('2026-11-23');
    expect(startOfWeek('2026-11-28', 'sunday')).toBe('2026-11-22');
    // A Monday is its own week start; a Sunday belongs to the previous Monday's week.
    expect(startOfWeek('2026-11-23', 'monday')).toBe('2026-11-23');
    expect(startOfWeek('2026-11-29', 'monday')).toBe('2026-11-23');
    expect(startOfWeek('2026-11-29', 'sunday')).toBe('2026-11-29');
  });
});

describe('units', () => {
  it('converts between kg and lb', () => {
    expect(kgToLb(100)).toBeCloseTo(220.462, 3);
    expect(lbToKg(225)).toBeCloseTo(102.058, 3);
    expect(toKg(fromKg(87.5, 'lb'), 'lb')).toBeCloseTo(87.5, 10);
    expect(fromKg(60, 'kg')).toBe(60);
  });

  it('formats weights with at most one decimal place', () => {
    expect(formatWeight(102.5, 'kg')).toBe('102.5 kg');
    expect(formatWeight(100, 'kg')).toBe('100 kg');
    expect(formatWeight(100, 'lb')).toBe('220.5 lb');
  });
});

describe('money', () => {
  it('formats minor units as currency', () => {
    expect(formatMoney(1234, 'GBP')).toBe('£12.34');
    expect(formatMoney(5, 'GBP')).toBe('£0.05');
  });

  it('converts major to minor units without float errors', () => {
    expect(toMinorUnits(0.1 + 0.2)).toBe(30);
    expect(toMinorUnits(19.99)).toBe(1999);
  });
});

describe('formatBytes', () => {
  it('formats sizes with sensible units', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5 MB');
  });
});
