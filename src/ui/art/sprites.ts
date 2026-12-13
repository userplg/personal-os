import type { AppTheme } from '../theme';

/*
 * Original pixel-art sprites, drawn as character grids: one character per
 * pixel, '.' is transparent and every other character names a colour from the
 * theme's `art` palette (see SPRITE_COLOURS). Changing the theme recolours
 * them, so the same art works as a day scene (light) and a night scene (dark).
 */

export type ArtColour = keyof AppTheme['art'];

export const SPRITE_COLOURS: Record<string, ArtColour> = {
  L: 'pineLight',
  P: 'pine',
  D: 'pineDark',
  T: 'trunk',
  F: 'fur',
  S: 'furShade',
  E: 'ear',
  K: 'eye',
  R: 'scarf',
  O: 'flower',
};

export const PINE = [
  '......L......',
  '.....LPD.....',
  '....LPPPD....',
  '.....PPD.....',
  '....LPPPD....',
  '...LPPPPPD...',
  '....PPPPD....',
  '...LPPPPPD...',
  '..LPPPPPPPD..',
  '...PPPPPPD...',
  '..LPPPPPPPD..',
  '.LPPPPPPPPPD.',
  '..PPPPPPPPD..',
  '.LPPPPPPPPPD.',
  'LPPPPPPPPPPPD',
  '.....TTT.....',
  '.....TTT.....',
];

/** The app's mascot: a small rabbit in a scarf. */
export const MASCOT = [
  '..FF....FF..',
  '..FE....EF..',
  '..FE....EF..',
  '..FE....EF..',
  '..FF....FF..',
  '.FFFFFFFFFF.',
  '.FFFFFFFFFFS',
  '.FFKFFFFKFFS',
  '.FFFFEEFFFFS',
  '.FFFFFFFFFFS',
  '..RRRRRRRR..',
  '..FFFFFFFFS.',
  '.FFFFFFFFFFS',
  '..FFS..FFS..',
];

export const FLOWER = ['.O.O.', '..O..', '.O.O.', '..P..', '..P..'];

export interface PixelRun {
  x: number;
  y: number;
  width: number;
  colour: ArtColour;
}

/** Turns a sprite into horizontal runs of one colour, so it draws with few rectangles. */
export function spriteRuns(rows: readonly string[]): PixelRun[] {
  const runs: PixelRun[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const char = row[x]!;
      let end = x + 1;
      while (end < row.length && row[end] === char) end += 1;
      const colour = SPRITE_COLOURS[char];
      if (colour) runs.push({ x, y, width: end - x, colour });
      else if (char !== '.') throw new Error(`Unknown sprite colour "${char}"`);
      x = end;
    }
  });
  return runs;
}

/** A pixel-stepped hill outline: an SVG path over `width`, rising to `peak` pixels. */
export function hillPath(width: number, baseY: number, peak: number, phase: number): string {
  const step = 4;
  let path = `M0 ${baseY}`;
  for (let x = 0; x <= width; x += step) {
    const wave = Math.sin((x / width) * Math.PI * 2 + phase) * 0.5 + 0.5;
    const y = Math.round(baseY - wave * peak);
    path += ` V${y} H${Math.min(x + step, width)}`;
  }
  return `${path} V${baseY} Z`;
}
