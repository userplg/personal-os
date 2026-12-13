import { afterEach, describe, expect, it } from 'vitest';
import { readAppearance, setAppearance } from './appearance';

afterEach(() => localStorage.clear());

describe('appearance', () => {
  it('defaults to following the system', () => {
    expect(readAppearance()).toBe('system');
  });

  it('remembers a choice on this device', () => {
    setAppearance('light');
    expect(readAppearance()).toBe('light');
    setAppearance('system');
    expect(localStorage.length).toBe(0);
  });

  it('ignores junk in storage', () => {
    localStorage.setItem('personal-os.appearance', 'purple');
    expect(readAppearance()).toBe('system');
  });
});
