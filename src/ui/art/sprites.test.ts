import { describe, expect, it } from 'vitest';
import { darkTheme, lightTheme } from '../theme';
import { FLOWER, hillPath, MASCOT, PINE, SPRITE_COLOURS, spriteRuns } from './sprites';

describe('pixel art', () => {
  it.each([
    ['pine', PINE],
    ['mascot', MASCOT],
    ['flower', FLOWER],
  ])('%s is a rectangle of known colours', (_, rows) => {
    const width = rows[0]!.length;
    for (const row of rows) expect(row).toHaveLength(width);
    expect(() => spriteRuns(rows)).not.toThrow();
  });

  it('merges same-colour pixels into runs', () => {
    expect(spriteRuns(['.PPD', 'T..T'])).toEqual([
      { x: 1, y: 0, width: 2, colour: 'pine' },
      { x: 3, y: 0, width: 1, colour: 'pineDark' },
      { x: 0, y: 1, width: 1, colour: 'trunk' },
      { x: 3, y: 1, width: 1, colour: 'trunk' },
    ]);
    expect(() => spriteRuns(['X'])).toThrow(/Unknown sprite colour/);
  });

  it('has every sprite colour in both themes', () => {
    for (const colour of Object.values(SPRITE_COLOURS)) {
      expect(lightTheme.art[colour]).toBeTruthy();
      expect(darkTheme.art[colour]).toBeTruthy();
    }
  });

  it('draws hills as a closed, stepped path', () => {
    const path = hillPath(40, 50, 10, 0);
    expect(path.startsWith('M0 50')).toBe(true);
    expect(path.endsWith('V50 Z')).toBe(true);
  });
});
