import { ball, blank, dots, toGrid } from './lib.ts';
import type { Grid, SheetDef } from './lib.ts';
import { line } from './kit.ts';

// Splitter: two crawlers fused back to back into one swollen body, a glowing seam down the
// middle where it will tear apart. A head at each end. Faces right.
// Frames 0-3 crawl (the body pulses, the seam glows brighter), 4 about to split.

const SKIN = 'fgijJ';

function frame(f: number): Grid {
  const c = blank(32, 32);
  const pulse = [0, 0.5, 1, 0.5, 1.6][f];
  const step = f % 2 === 0;

  // legs, two sets
  const legs: Array<[number, number, string]> = [];
  for (const x of [7, 11, 19, 23]) {
    const dx = step ? (x < 16 ? -1 : 1) : 0;
    legs.push([x + dx, 26, 'g'], [x + dx, 27, 'g'], [x + dx + (x < 16 ? -1 : 1), 28, 'i']);
  }
  dots(c, legs);

  // the two halves
  ball(c, 10.5, 19.5, 7.4 + pulse * 0.3, 7, SKIN, -0.14);
  ball(c, 21, 19.5, 7.4 + pulse * 0.3, 7, SKIN, -0.1);
  // swollen veins
  line(c, 6, 17, 10, 21, 'N', false, SKIN);
  line(c, 10, 21, 13, 19, 'N', false, SKIN);
  line(c, 25, 17, 21, 22, 'N', false, SKIN);
  line(c, 21, 22, 19, 19, 'N', false, SKIN);

  // the seam: a tearing line of red flesh, wider as it pulses
  const seamX = 16;
  for (let y = 13; y <= 26; y++) {
    const w = Math.sin(((y - 13) / 13) * Math.PI) * (0.6 + pulse * 0.6);
    for (let x = Math.round(seamX - w); x <= Math.round(seamX + w); x++) c[y][x] = 'X';
    c[y][seamX] = pulse > 0.9 && y > 15 && y < 24 ? 'y' : 'x';
  }
  if (pulse > 1.2) dots(c, [[16, 17, 'F'], [16, 20, 'w'], [15, 22, 'y']]);
  // stitches of stretched skin across the seam
  for (const y of [15, 19, 23]) line(c, 14, y, 18, y + 1, 'f');

  // gloss and spots
  dots(c, [
    [7, 14, 'K'], [8, 14, 'J'], [6, 15, 'J'], [18, 14, 'K'], [19, 14, 'J'],
    [9, 18, 'g'], [12, 22, 'g'], [22, 21, 'g'], [24, 17, 'g'],
  ]);
  // bone spikes
  for (const [x, y] of [[9, 13], [13, 13], [20, 13], [24, 14]]) {
    dots(c, [[x, y, '6'], [x, y - 1, '7'], [x - 1, y - 2, 'w']]);
  }

  // front head (right)
  ball(c, 27, 20, 3.6, 3.4, SKIN, 0.02);
  dots(c, [[27, 18, 'E'], [28, 19, 'E'], [26, 19, 'x'], [29, 21, 'x'], [30, 20, 'w'], [30, 22, 'w'], [29, 22, 'x']]);
  // back head (left), smaller, looking the other way
  ball(c, 4, 21, 3, 2.9, SKIN, -0.08);
  dots(c, [[3, 20, 'E'], [2, 21, 'x'], [1, 21, 'w'], [1, 23, 'w'], [2, 22, 'x']]);

  return toGrid(c);
}

export const SPLITTER: SheetDef = { name: 'splitter', frameW: 32, frameH: 32, frames: [0, 1, 2, 3, 4].map(frame) };
