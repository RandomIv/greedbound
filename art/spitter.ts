import { ball, blank, dots, toGrid } from './lib.ts';
import type { Grid, SheetDef } from './lib.ts';

// Spitter: a bloated yellow toad with acid glands on its back and a glowing throat sac.
// Faces right. Frames 0-3 idle (the sac swells and shrinks), 4 wind-up, 5 spit.

const SKIN = '89ABCD';
const ACID = 'GHI';

interface Pose {
  sac: number; // throat sac radius
  squash: number; // body flattening
  mouth: 'shut' | 'open';
  eye: 'open' | 'squint';
}

const POSES: Pose[] = [
  { sac: 3.4, squash: 0, mouth: 'shut', eye: 'open' },
  { sac: 3.9, squash: 0, mouth: 'shut', eye: 'open' },
  { sac: 4.4, squash: 0.3, mouth: 'shut', eye: 'open' },
  { sac: 3.9, squash: 0, mouth: 'shut', eye: 'open' },
  { sac: 5.0, squash: 0.8, mouth: 'shut', eye: 'squint' },
  { sac: 3.0, squash: -0.4, mouth: 'open', eye: 'open' },
];

function frame(p: Pose): Grid {
  const c = blank(32, 32);
  const top = Math.round(p.squash); // body top moves down when squashed

  // back leg (haunch) behind the body
  ball(c, 7.5, 24.5, 3.6, 3.4, SKIN, -0.1);
  dots(c, [[4, 27, '9'], [5, 28, '8'], [6, 28, '9'], [7, 28, '8']]);

  // body
  ball(c, 13.5, 20 + top / 2, 8.2, 7 - p.squash, SKIN, -0.12);
  // head bump
  ball(c, 19, 16 + top, 5, 4.2, SKIN, -0.06);

  // throat sac, glowing acid green
  ball(c, 21, 22.5, p.sac, p.sac * 0.9, ACID, -0.05);
  dots(c, [[Math.round(20 - p.sac / 3), Math.round(21 - p.sac / 3), 'w']]);

  // front leg
  ball(c, 17, 26.5, 2.2, 2, SKIN, -0.1);
  dots(c, [[15, 28, '9'], [16, 28, 'A'], [17, 28, '9'], [18, 28, 'A'], [19, 28, '9']]);

  // warts on the back
  dots(c, [
    [9, 15 + top, 'A'], [10, 15 + top, '9'],
    [7, 18 + top, 'A'], [12, 17 + top, 'A'],
    [6, 21, 'A'], [10, 21, '9'],
  ]);
  // acid glands (pustules) along the back
  const gland = (x: number, y: number) =>
    dots(c, [[x, y, 'H'], [x + 1, y, 'G'], [x, y - 1, 'I'], [x + 1, y - 1, 'H']]);
  gland(11, 13 + top);
  gland(7, 15 + top);
  gland(14, 12 + top);

  // eye with slit pupil, on top of the head
  const ey = 13 + top;
  if (p.eye === 'open') {
    dots(c, [
      [19, ey - 1, 'D'], [20, ey - 1, 'D'],
      [18, ey, 'w'], [19, ey, 'E'], [20, ey, '0'], [21, ey, 'E'],
      [18, ey + 1, 'w'], [19, ey + 1, 'E'], [20, ey + 1, '0'], [21, ey + 1, 'X'],
      [19, ey + 2, 'A'], [20, ey + 2, 'A'],
    ]);
  } else {
    dots(c, [
      [18, ey, 'A'], [19, ey, 'C'], [20, ey, 'C'], [21, ey, 'A'],
      [18, ey + 1, '9'], [19, ey + 1, '0'], [20, ey + 1, '0'], [21, ey + 1, '9'],
    ]);
  }

  // mouth
  const my = 18 + top;
  if (p.mouth === 'shut') {
    dots(c, [
      [19, my - 1, 'C'], [20, my - 1, 'C'], [21, my - 1, 'B'],
      [19, my, '9'], [20, my, '8'], [21, my, '8'], [22, my, '8'], [23, my, '8'], [23, my - 1, '9'],
    ]);
  } else {
    dots(c, [
      [20, my - 1, '8'], [21, my - 1, '8'], [22, my - 1, '8'], [23, my - 1, '9'],
      [20, my, 'x'], [21, my, 'X'], [22, my, 'X'], [23, my, 'x'],
      [20, my + 1, '8'], [21, my + 1, 'x'], [22, my + 1, 'x'], [23, my + 1, '8'],
      // acid leaving the mouth
      [24, my, 'H'], [25, my, 'I'], [26, my, 'I'], [26, my - 1, 'H'], [27, my, 'H'], [25, my + 1, 'G'],
      [28, my - 1, 'I'], [29, my, 'H'],
    ]);
  }

  // drool
  dots(c, [[22, my + 1, 'H'], [22, my + 2, 'I']]);
  return toGrid(c);
}

export const SPITTER: SheetDef = {
  name: 'spitter',
  frameW: 32,
  frameH: 32,
  frames: POSES.map(frame),
};
