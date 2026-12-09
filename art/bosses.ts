import { ball, blank, dots, toGrid } from './lib.ts';
import type { Grid, SheetDef } from './lib.ts';
import { disc, line, put, rect, remap, ring } from './kit.ts';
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

// ---------- Warden ----------

function warden(f: number): Grid {
  const c = blank(64, 64);
  const breathe = f === 1 ? 1 : 0;
  const pull = f === 2 ? -3 : 0; // shield pulled back to the side
  const bash = f === 3;

  // legs: two stone pillars
  block(c, 20, 48, 29, 61, CAVE);
  block(c, 35, 48, 44, 61, CAVE);
  dots(c, [[22, 54, '?'], [40, 55, '?'], [41, 55, '%']]);

  // torso: stacked blocks
  block(c, 15, 26 + breathe, 49, 49, CAVE);
  block(c, 20, 18 + breathe, 44, 28 + breathe, CAVE);
  // cracks
  line(c, 26, 30, 24, 40, '?');
  line(c, 24, 40, 28, 46, '?');
  line(c, 41, 32, 44, 42, '?');
  // rune lines across the chest
  line(c, 19, 36, 45, 36, '(');
  dots(c, [[32, 32, '!'], [31, 33, ')'], [33, 33, ')'], [32, 34, ')'], [32, 31, ')']]);
  // moss on the shoulders
  dots(c, [[21, 18, 'W'], [22, 18, '2'], [23, 18, 'W'], [24, 18, 'W'], [42, 18, 'W'], [43, 18, '2'], [16, 26, 'W'], [17, 26, '2'], [47, 26, 'W']]);

  // head: a small block with a single glowing slit
  block(c, 26, 8 + breathe, 38, 18 + breathe, CAVE);
  rect(c, 28, 12 + breathe, 36, 13 + breathe, '?');
  line(c, 29, 12 + breathe, 35, 12 + breathe, f >= 2 ? '!' : ')');
  dots(c, [[27, 8 + breathe, 'W'], [28, 8 + breathe, '2']]);

  // right arm (viewer's right): a heavy fist
  block(c, 48, 28 + breathe, 56, 44 + breathe, CAVE);
  ball(c, 52, 48 + breathe, 5.4, 4.6, CAVE, -0.05);
  dots(c, [[50, 51, '?'], [53, 51, '?']]);

  // tower shield on the left arm, carrying the seal
  const sx = bash ? 3 : 6 + pull;
  const sy = bash ? 20 : 22;
  const sw = bash ? 24 : 20;
  const sh = bash ? 40 : 36;
  block(c, sx, sy, sx + sw, sy + sh, STONE);
  // metal rim
  for (let x = sx; x <= sx + sw; x++) {
    put(c, x, sy, 'n');
    put(c, x, sy + sh, 'm');
  }
  for (let y = sy; y <= sy + sh; y++) {
    put(c, sx, y, 'n');
    put(c, sx + sw, y, 'm');
  }
  const mx = sx + Math.round(sw / 2);
  const my = sy + Math.round(sh / 2);
  ring(c, mx, my, 7, 7, 1, f >= 2 ? '!' : ')');
  ring(c, mx, my, 4, 4, 1, ')');
  dots(c, [[mx, my, '!'], [mx - 1, my, ')'], [mx, my - 9, ')'], [mx, my + 8, ')'], [mx - 9, my, ')'], [mx + 8, my, ')']]);
  dots(c, [[sx + 2, sy + 2, 'o'], [sx + 3, sy + 2, 'o']]);

  if (bash) {
    // impact lines in front of the shield
    for (const y of [24, 34, 44, 54]) line(c, 0, y, 1, y - 1, '+');
    dots(c, [[1, 30, '*'], [1, 40, '*'], [2, 50, '*']]);
  }
  return toGrid(c);
}

export const WARDEN: SheetDef = { name: 'boss-warden', frameW: 64, frameH: 64, frames: [0, 1, 2, 3].map(warden) };

// ---------- Pit Maw ----------

function maw(f: number): Grid {
  const c = blank(64, 64);
  // the hole it rises from
  disc(c, 32, 56, 22, 6.5, ':');
  ring(c, 32, 56, 22, 6.5, 1, '+');
  disc(c, 32, 56.5, 18, 4.5, 'ο');
  disc(c, 32, 57, 12, 2.6, '~');
  disc(c, 32, 57, 6, 1.4, '^');
  // rubble around the rim
  dots(c, [[9, 53, '='], [10, 52, '+'], [54, 54, '='], [55, 53, '+'], [12, 60, '-'], [50, 60, '-'], [20, 51, '*'], [44, 50, '*']]);

  if (f === 0) {
    // just breaking through: the tip of the head and glowing cracks
    ball(c, 32, 52, 9, 5, HIDE, -0.05);
    line(c, 26, 50, 38, 50, '~', false, HIDE);
    for (const [x0, x1] of [[8, 18], [46, 58]]) line(c, x0, 58, x1, 55, '^');
    return toGrid(c);
  }

  const top = f === 1 ? 22 : 10; // how far it has risen
  const roar = f === 3;
  // body: segments from the hole up to the head, glowing between them
  for (let y = 54; y >= top + 16; y -= 5) {
    const w = 10 + (54 - y) * 0.04;
    ball(c, 32 + Math.sin(y * 0.15) * 1.5, y, w, 3.6, HIDE, -0.05);
    line(c, 32 - w + 2, y + 3, 32 + w - 2, y + 3, '~', false, HIDE);
  }
  // rune collar: an ancient stone ring locked around its neck
  const cy = top + 16;
  disc(c, 32, cy, 15, 5, ';');
  ring(c, 32, cy, 15, 5, 1, '=');
  line(c, 18, cy - 2, 46, cy - 2, '+', false, ';');
  for (let x = 20; x <= 44; x += 4) dots(c, [[x, cy, ')'], [x, cy + 1, '(']]);
  dots(c, [[32, cy, '!'], [17, cy, 'n'], [47, cy, 'n'], [16, cy + 1, 'm'], [48, cy + 1, 'm']]);
  // broken chain links hanging off the collar
  for (const x of [17, 47]) for (let k = 1; k <= 4; k++) put(c, x + (k % 2), cy + 1 + k, k % 2 ? 'n' : 'm');

  // head: a huge round mouth facing you
  ball(c, 32, top + 4, 15, 12, HIDE, 0.02);
  const mr = roar ? 9 : 6;
  disc(c, 32, top + 6, mr, mr * 0.8, 'x');
  disc(c, 32, top + 6, mr - 2, (mr - 2) * 0.8, 'ο');
  disc(c, 32, top + 7, mr - 4, Math.max(1, (mr - 4) * 0.7), '~');
  if (roar) disc(c, 32, top + 7, 2, 1.2, '@');
  // rings of teeth
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const x = 32 + Math.cos(a) * (mr - 0.5);
    const y = top + 6 + Math.sin(a) * (mr - 0.5) * 0.8;
    put(c, Math.round(x), Math.round(y), i % 2 ? 'w' : 'θ');
  }
  if (roar) {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.3;
      put(c, Math.round(32 + Math.cos(a) * 5), Math.round(top + 6 + Math.sin(a) * 4), 'θ');
    }
  }
  // eyes: clusters above the mouth
  for (const [x, y] of [[22, top - 2], [26, top - 5], [38, top - 5], [42, top - 2], [32, top - 6]] as Array<[number, number]>) {
    dots(c, [[x, y, 'E'], [x + 1, y, roar ? 'F' : 'E'], [x, y + 1, 'x']]);
  }
  // magma cracks across the hide
  line(c, 19, top + 8, 23, top + 13, '~', false, HIDE);
  line(c, 45, top + 8, 41, top + 13, '~', false, HIDE);
  line(c, 24, top - 6, 21, top - 3, '^', false, HIDE);
  // spines on the crown
  for (const x of [24, 30, 36, 41]) dots(c, [[x, top - 8, 'σ'], [x, top - 9, 'τ'], [x - 1, top - 10, 'w']]);
  remap(c, (x) => x > 40, { τ: 'σ', σ: 'ρ' });

  if (roar) {
    // shock rings
    for (const [x0, y0, x1, y1] of [[4, 8, 8, 12], [60, 8, 56, 12], [3, 20, 7, 21], [61, 20, 57, 21]] as Array<[number, number, number, number]>) {
      line(c, x0, y0, x1, y1, '^');
    }
  }
  return toGrid(c);
}

export const PIT_MAW: SheetDef = { name: 'boss-maw', frameW: 64, frameH: 64, frames: [0, 1, 2, 3].map(maw) };

