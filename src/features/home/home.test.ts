import { describe, expect, it } from 'vitest';
import { formatRelativeDay } from '@/core/lib/dates';
import { greetingFor } from './greeting';

describe('home', () => {
  it('greets by time of day', () => {
    expect(greetingFor(8)).toBe('Good morning');
    expect(greetingFor(13)).toBe('Good afternoon');
    expect(greetingFor(21)).toBe('Good evening');
    expect(greetingFor(2)).toBe('Good evening');
  });

  it('formats days relative to today', () => {
    expect(formatRelativeDay('2026-11-29', '2026-11-29')).toBe('today');
    expect(formatRelativeDay('2026-11-28', '2026-11-29')).toBe('yesterday');
    expect(formatRelativeDay('2026-11-24', '2026-11-29')).toBe('Tue 24 Nov');
  });
});
