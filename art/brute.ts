import { ball, blank, dots, toGrid } from './lib.ts';
import type { Grid, SheetDef } from './lib.ts';
import { line, put } from './kit.ts';

// Brute: a hunched ox-blood beast with a bone shoulder plate, a curved horn, tusks and huge fists.
// Faces right. Frames 0-3 heavy walk, 4 wind-up (crouched, snorting, eyes red), 5 charge.

const HIDE = 'αβγδε';
const BONE = 'ζηθ';

interface Pose {
  bob: number; // body up/down
  lean: number; // forward lean of head and arm
  legA: number; // back leg x offset
  legB: number; // front leg x offset
  fist: number; // fist forward offset
  mode: 'walk' | 'wind' | 'charge';
}

const POSES: Pose[] = [
  { bob: 0, lean: 0, legA: -1, legB: 1, fist: 0, mode: 'walk' },
  { bob: 1, lean: 0, legA: 0, legB: 0, fist: 1, mode: 'walk' },
  { bob: 0, lean: 0, legA: 1, legB: -1, fist: 0, mode: 'walk' },
  { bob: 1, lean: 0, legA: 0, legB: 0, fist: -1, mode: 'walk' },
  { bob: 2, lean: -1, legA: -1, legB: 0, fist: -2, mode: 'wind' },
  { bob: 0, lean: 2, legA: -3, legB: 3, fist: 2, mode: 'charge' },
];

function frame(p: Pose): Grid {
  const c = blank(32, 32);
  const b = p.bob;

  // back arm (darker), behind the body
  ball(c, 9 + p.fist * -0.5, 24 + b, 3, 3.4, HIDE, -0.25);

  // legs: short and thick
  ball(c, 10 + p.legA, 27, 3, 3, HIDE, -0.18);
  ball(c, 17 + p.legB, 27, 3.2, 3, HIDE, -0.1);
  dots(c, [
    [8 + p.legA, 29, 'α'], [10 + p.legA, 29, 'α'], [12 + p.legA, 29, 'α'],
    [15 + p.legB, 29, 'α'], [17 + p.legB, 29, 'α'], [19 + p.legB, 29, 'α'],
  ]);

  // hunched torso
  ball(c, 13.5, 18 + b, 9.2, 8.4, HIDE, -0.14);
  // pale chest and belly fur
  dots(c, [[18, 20 + b, 'δ'], [19, 22 + b, 'γ'], [17, 23 + b, 'γ'], [20, 19 + b, 'δ'], [19, 18 + b, 'ε']]);

  // bone shoulder plate with spikes
  ball(c, 11, 13 + b, 5.6, 3.2, BONE, -0.05);
  line(c, 9, 11 + b, 9, 15 + b, 'ζ');
  line(c, 13, 11 + b, 13, 15 + b, 'ζ');
  dots(c, [
    [7, 10 + b, 'θ'], [6, 9 + b, 'w'], [10, 9 + b, 'θ'], [9, 8 + b, 'w'], [13, 9 + b, 'θ'], [13, 8 + b, 'w'],
    [8, 12 + b, 'ζ'], [12, 12 + b, 'ζ'],
  ]);

  // head, low and forward
  const hx = 23 + p.lean;
  const hy = 18 + b + (p.mode === 'wind' ? 1 : 0);
  ball(c, hx, hy, 5.6, 5, HIDE, -0.06);
  // snout
  ball(c, hx + 3.5, hy + 1.5, 2.6, 2.2, 'βγδ', 0.05);
  dots(c, [[hx + 5, hy + 1, 'α'], [hx + 4, hy + 2, 'α']]);
  // horn sweeping forward
  dots(c, [
    [hx - 2, hy - 4, 'ζ'], [hx - 1, hy - 4, 'η'], [hx - 1, hy - 5, 'η'], [hx, hy - 5, 'θ'],
    [hx, hy - 6, 'η'], [hx + 1, hy - 6, 'θ'], [hx + 1, hy - 7, 'θ'], [hx + 2, hy - 7, 'θ'],
    [hx + 2, hy - 8, 'w'], [hx + 3, hy - 8, 'w'], [hx + 3, hy - 9, 'w'],
  ]);
  // tusk
  dots(c, [[hx + 3, hy + 3, 'θ'], [hx + 4, hy + 3, 'w'], [hx + 5, hy + 2, 'w']]);
  // brow and eye
  const eye = p.mode === 'walk' ? 'z' : 'E';
  dots(c, [[hx - 1, hy - 1, 'α'], [hx, hy - 1, 'α'], [hx + 1, hy - 1, 'α'], [hx + 2, hy - 2, 'α'], [hx, hy, eye], [hx + 1, hy, eye], [hx + 2, hy, p.mode === 'walk' ? '7' : 'F']]);
  // mouth line
  line(c, hx + 1, hy + 3, hx + 3, hy + 3, 'α');

  // front arm and fist on the ground
  const fx = 20 + p.fist + p.lean;
  ball(c, fx - 2, 22 + b, 3, 3.6, HIDE, -0.02);
  ball(c, fx, 26 + Math.min(b, 1), 3.4, 2.8, HIDE, 0.04);
  dots(c, [[fx - 1, 28, 'α'], [fx + 1, 28, 'α'], [fx - 2, 25, 'ε'], [fx - 1, 24, 'ε']]);

  // effects
  if (p.mode === 'wind') {
    // snorting steam
    dots(c, [[hx + 7, hy + 1, '+'], [hx + 8, hy, '='], [hx + 7, hy - 1, '*'], [hx + 6, hy + 3, '=']]);
    // dust kicked up behind
    dots(c, [[3, 29, '>'], [4, 28, '<'], [2, 28, '}']]);
  }
  if (p.mode === 'charge') {
    // speed lines behind
    for (const [y, len] of [[12, 4], [17, 5], [22, 3], [26, 4]] as Array<[number, number]>) {
      line(c, 0, y + b, len - 1, y + b, '+');
      put(c, len, y + b, '*');
    }
  }
  return toGrid(c);
}

export const BRUTE: SheetDef = { name: 'brute', frameW: 32, frameH: 32, frames: POSES.map(frame) };
