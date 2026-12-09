import { ball, blank, dots, toGrid } from './lib.ts';
import type { Grid, SheetDef } from './lib.ts';
import { line, put, rect, ring } from './kit.ts';
import type { Cells } from './kit.ts';

// The three guardians, 64x64, front-facing (they stand their ground instead of chasing).
// All of them carry the seal's teal runes, the same colour as the carvings and shrines.
//   Sentinel  (wave 5, dirt)    - a clay golem wrapped in roots, wearing a carved stone mask
//   Warden    (wave 10, caves)  - a mossy stone golem with a tower shield
//   Pit Maw   (wave 15, volcano)- a huge worm bound in an ancient rune collar, rising from a hole
// Frames per boss: 0-1 idle, 2 wind-up, 3 attack (the Maw: 0 emerging, 1 risen, 2 idle, 3 roar).

const CLAY = 'κλμνξ';
const STONE = ':;-=+*';
const CAVE = '%_`,ψ';
const HIDE = 'οπρστ';

/** A stone block lit from the top left: light top edge and left side, dark right side and bottom. */
function block(c: Cells, x0: number, y0: number, x1: number, y1: number, ramp: string): void {
  rect(c, x0, y0, x1, y1, ramp[2]);
  rect(c, x0, y0, x1, y0 + 1, ramp[4]);
  rect(c, x0, y0, x0 + 1, y1, ramp[3]);
  rect(c, x1 - 1, y0 + 2, x1, y1, ramp[1]);
  rect(c, x0 + 2, y1, x1, y1, ramp[1]);
  put(c, x0, y0, ramp[ramp.length - 1]);
}

function runeEye(c: Cells, x: number, y: number, bright: boolean): void {
  dots(c, [[x, y, bright ? '!' : ')'], [x + 1, y, ')'], [x - 1, y, '('], [x + 2, y, '(']]);
}

// ---------- Sentinel ----------

function sentinel(f: number): Grid {
  const c = blank(64, 64);
  const breathe = f === 1 ? 1 : 0;
  const raise = f === 2;
  const slam = f === 3;

  // legs
  ball(c, 23, 55, 6, 6, CLAY, -0.25);
  ball(c, 41, 55, 6, 6, CLAY, -0.2);
  dots(c, [[19, 60, 'κ'], [23, 61, 'κ'], [27, 60, 'κ'], [37, 60, 'κ'], [41, 61, 'κ'], [45, 60, 'κ']]);

  // arms (behind the body when raised, hanging at the sides otherwise)
  const armY = raise ? 14 : slam ? 50 : 42 + breathe;
  const armX = raise ? 13 : slam ? 9 : 10;
  const arm = (side: number) => {
    const sx = 32 + side * 17;
    const fx = 32 + side * (32 - armX);
    line(c, sx, 28, fx, armY, 'λ');
    ball(c, (sx + fx) / 2, (28 + armY) / 2, 4.6, 6, CLAY, side < 0 ? -0.16 : -0.26);
    ball(c, fx, armY, 6.4, 5.6, CLAY, side < 0 ? -0.1 : -0.22);
    // stone knuckles
    dots(c, [[fx - 3, armY + 3, '='], [fx - 1, armY + 4, '='], [fx + 1, armY + 4, '='], [fx + 3, armY + 3, '-']]);
  };
  if (raise) {
    arm(-1);
    arm(1);
  }

  // body
  ball(c, 32, 38 + breathe, 17, 15, CLAY, -0.2);
  // shoulders
  ball(c, 16, 28 + breathe, 7, 6, CLAY, -0.12);
  ball(c, 48, 28 + breathe, 7, 6, CLAY, -0.24);
  // clay cracks and pebbles stuck in it
  line(c, 22, 32, 26, 40, 'κ');
  line(c, 40, 44, 45, 38, 'κ');
  dots(c, [[19, 42, '='], [20, 42, '+'], [44, 47, '-'], [36, 49, '='], [27, 46, '=']]);
  // roots binding the body
  for (const [x0, y0, x1, y1] of [[14, 30, 50, 46], [16, 46, 48, 30]] as Array<[number, number, number, number]>) {
    line(c, x0, y0 + 1, x1, y1 + 1, 'l');
    line(c, x0, y0, x1, y1, 'L');
    line(c, x0, y0 - 1, x1, y1 - 1, 'k', false, CLAY);
  }
  // the seal carved on the chest
  ring(c, 32, 38 + breathe, 5, 4.2, 1, f === 3 ? '!' : ')');
  dots(c, [[32, 38 + breathe, '!'], [31, 38 + breathe, ')']]);

  if (!raise) {
    arm(-1);
    arm(1);
  }

  // head: a carved stone mask
  const hy = 16 + breathe + (slam ? 4 : 0);
  ball(c, 32, hy, 10, 9.5, STONE, 0.02);
  rect(c, 24, hy - 2, 40, hy - 1, ';');
  line(c, 25, hy - 3, 39, hy - 3, '+');
  runeEye(c, 27, hy + 1, f !== 0);
  runeEye(c, 36, hy + 1, f !== 0);
  line(c, 32, hy - 7, 32, hy - 4, ')');
  dots(c, [[31, hy - 5, '('], [33, hy - 5, '(']]);
  line(c, 28, hy + 5, 36, hy + 5, ':');
  dots(c, [[29, hy + 6, ';'], [32, hy + 6, ';'], [35, hy + 6, ';']]);
  // roots sprouting from the top of the head
  dots(c, [[26, hy - 9, 'L'], [25, hy - 10, 'L'], [24, hy - 12, 'k'], [37, hy - 9, 'L'], [39, hy - 11, 'L'], [40, hy - 12, 'k'], [33, hy - 10, 'l']]);

  if (slam) {
    // dust and cracks where the fists hit
    for (const x of [6, 13, 51, 58]) dots(c, [[x, 58, '>'], [x + 1, 57, '<'], [x - 1, 59, '}']]);
    line(c, 2, 61, 14, 59, ']');
    line(c, 50, 59, 62, 61, ']');
  }
  return toGrid(c);
}

export const SENTINEL: SheetDef = { name: 'boss-sentinel', frameW: 64, frameH: 64, frames: [0, 1, 2, 3].map(sentinel) };
