// Draws the app icon (public/logo.svg) from the app's own pixel-art sprites and
// the dark theme's night palette: a rabbit between two pines, under the moon.
// Run: npm run logo   (then `npm run icons` makes the PNGs and favicon)
import { writeFileSync } from 'node:fs';
import { MASCOT, PINE, spriteRuns } from '../src/ui/art/sprites.ts';
import { darkTheme } from '../src/ui/theme.ts';

const art = darkTheme.art;
const GRID = 40; // the icon is 40×40 art pixels
const PX = 512 / GRID;

const rects: string[] = [];
function px(x: number, y: number, width: number, height: number, fill: string) {
  rects.push(
    `<rect x="${+(x * PX).toFixed(2)}" y="${+(y * PX).toFixed(2)}" width="${+(width * PX).toFixed(2)}" height="${+(height * PX).toFixed(2)}" fill="${fill}"/>`,
  );
}
function sprite(rows: readonly string[], left: number, top: number) {
  for (const run of spriteRuns(rows)) px(left + run.x, top + run.y, run.width, 1, art[run.colour]);
}

// Stars: a few single pixels and two small sparkles.
for (const [x, y] of [
  [5, 4],
  [12, 8],
  [20, 3],
  [25, 10],
  [36, 15],
  [3, 13],
  [17, 12],
]) {
  px(x!, y!, 1, 1, art.star);
}
for (const [x, y] of [
  [9, 6],
  [22, 7],
]) {
  px(x!, y! - 1, 1, 3, art.star);
  px(x! - 1, y!, 3, 1, art.star);
}

// The moon: a pixel disc with a little shading.
const MOON = { x: 31, y: 7, r: 3.6 };
for (let y = -4; y <= 4; y++) {
  for (let x = -4; x <= 4; x++) {
    if (x * x + y * y <= MOON.r * MOON.r) {
      const shade = x + y >= 3 && x * x + y * y > 5;
      px(MOON.x + x, MOON.y + y, 1, 1, shade ? '#d9cfa8' : '#f4ecc8');
    }
  }
}

// Far hills, then the near hill the scene stands on (pixel-stepped).
function hill(base: number, peak: number, phase: number, colour: string) {
  for (let x = 0; x < GRID; x += 2) {
    const wave = Math.sin((x / GRID) * Math.PI * 2 + phase) * 0.5 + 0.5;
    const top = Math.round(base - wave * peak);
    px(x, top, 2, GRID - top, colour);
  }
}
hill(30, 5, 0.6, art.hillFar);

sprite(PINE, 3, 14); // left pine
sprite(PINE, 24, 16); // right pine, a little further back

hill(33, 2, 2.2, art.hillNear);
px(0, 36, GRID, GRID - 36, art.ground);

sprite(MASCOT, 14, 20); // the rabbit, centre front

// Two flowers in the grass.
for (const [x, y] of [
  [8, 35],
  [32, 36],
]) {
  px(x!, y!, 1, 1, art.flower);
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" shape-rendering="crispEdges">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#151a2e"/>
      <stop offset="0.7" stop-color="#232a45"/>
      <stop offset="1" stop-color="#2c3350"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#sky)"/>
  ${rects.join('\n  ')}
</svg>
`;
writeFileSync('public/logo.svg', svg);
console.log(`public/logo.svg: ${rects.length} rects`);
