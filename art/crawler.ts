import { ball, blank, dots, toGrid } from './lib.ts';
import type { Grid, SheetDef } from './lib.ts';

// Crawler: a segmented green grub with bone spikes, three red eyes and snapping mandibles.
// Faces right. 4-frame crawl: a wave runs through the segments and the jaws open and close.

const SKIN = 'fgijJ';

// Vertical offset of each segment per frame (tail, middle, body, head).
const BOB = [
  [0, 1, 1, 0],
  [1, 1, 0, 0],
  [1, 0, 0, 1],
  [0, 0, 1, 1],
];
// Mandible gap per frame.
const JAW = [3, 2, 0, 2];

function legs(c: string[][], f: number): void {
  const a = f % 2 === 0;
  // far legs (darker), then near legs
  const far: Array<[number, number, string]> = a
    ? [[8, 25, 'f'], [7, 26, 'f'], [14, 26, 'f'], [13, 27, 'f'], [20, 26, 'f'], [21, 27, 'f']]
    : [[9, 25, 'f'], [9, 26, 'f'], [15, 26, 'f'], [15, 27, 'f'], [21, 26, 'f'], [22, 27, 'f']];
  const near: Array<[number, number, string]> = a
    ? [[11, 25, 'g'], [12, 26, 'g'], [12, 27, 'i'], [17, 26, 'g'], [16, 27, 'g'], [16, 28, 'i'], [24, 25, 'g'], [25, 26, 'g'], [25, 27, 'i']]
    : [[11, 25, 'g'], [10, 26, 'g'], [10, 27, 'i'], [17, 26, 'g'], [18, 27, 'g'], [18, 28, 'i'], [24, 25, 'g'], [23, 26, 'g'], [23, 27, 'i']];
  dots(c, far);
  dots(c, near);
}

function frame(f: number): Grid {
  const c = blank(32, 32);
  const [bt, bm, bb, bh] = BOB[f];
  legs(c, f);

  ball(c, 6, 23 + bt, 3.4, 3.0, SKIN, -0.08);
  ball(c, 10.5, 21.5 + bm, 4.6, 4.3, SKIN, -0.04, 'f');
  ball(c, 16, 20.5 + bb, 5.4, 5.2, SKIN, -0.02, 'f');
  ball(c, 22.3, 20 + bh, 6, 5.6, SKIN, 0, 'f');

  // glossy highlights
  dots(c, [
    [5, 21 + bt, 'K'],
    [9, 19 + bm, 'K'], [8, 20 + bm, 'J'],
    [14, 17 + bb, 'K'], [13, 18 + bb, 'J'], [15, 17 + bb, 'J'],
    [20, 16 + bh, 'K'], [19, 17 + bh, 'J'], [21, 16 + bh, 'J'],
  ]);

  // pale belly plates
  dots(c, [
    [10, 25 + bm, 'i'], [11, 25 + bm, 'i'],
    [15, 25 + bb, 'i'], [16, 25 + bb, 'i'], [17, 25 + bb, 'g'],
  ]);

  // bone spikes along the back, leaning backwards
  const spike = (x: number, y: number, tall: boolean) => {
    const pts: Array<[number, number, string]> = [
      [x, y, '6'],
      [x + 1, y, '$'],
      [x - 1, y - 1, '@'],
      [x, y - 1, '7'],
      [x - 1, y - 2, 'w'],
    ];
    if (tall) pts.push([x - 2, y - 3, 'w'], [x - 2, y - 2, '@']);
    dots(c, pts);
  };
  spike(7, 20 + bt, false);
  spike(11, 17 + bm, true);
  spike(16, 15 + bb, true);
  spike(21, 14 + bh, false);

  // eyes: one big, two small
  dots(c, [
    [24, 16 + bh, 'F'], [25, 16 + bh, 'E'],
    [24, 17 + bh, 'E'], [25, 17 + bh, 'x'],
    [21, 17 + bh, 'E'],
    [26, 18 + bh, 'E'],
  ]);

  // mouth: open, half, closed
  const g = JAW[f];
  const top = 20 + bh;
  const bottom = top + g;
  for (let y = top; y <= bottom; y++) {
    for (let x = 25; x <= 28; x++) {
      const edge = x === 25 || y === top || y === bottom;
      c[y][x] = g === 0 ? 'x' : edge ? 'x' : y === bottom - 1 ? 'y' : 'X';
    }
  }
  dots(c, [[26, top, 'w'], [28, top, 'w']]);
  if (g > 0) dots(c, [[27, bottom, 'w'], [25, bottom, 'x']]);

  // mandibles
  dots(c, [
    [28, top - 2, 'J'], [29, top - 1, '@'], [29, top, 'w'],
    [28, bottom + 2, 'j'], [29, bottom + 1, '@'], [29, bottom, 'w'],
  ]);
  if (g >= 2) dots(c, [[26, bottom + 1, 'y'], [26, bottom + 2, 'X']]);

  return toGrid(c);
}

export const CRAWLER: SheetDef = {
  name: 'crawler',
  frameW: 32,
  frameH: 32,
  frames: [0, 1, 2, 3].map(frame),
};
