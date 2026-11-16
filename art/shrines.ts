import { ball, blank, dots, part, recolor, stamp, toGrid } from './lib.ts';
import type { Grid, SheetDef } from './lib.ts';
import { line, put, rect, ring } from './kit.ts';

// Power-up shrines. Only the three milder ones are kept (decided 21 Nov): Magnet, Aegis, Piercing.
// Fury, Chrono and Gold Rush were dropped as too strong.
// Old stone pedestals with the seal's teal runes around the base (built by the same
// ancient people as the guardians), each with a glowing sign floating above it.
// Sheet 'shrines': 32x32, two frames per shrine (the sign bobs and sparkles): frame = type * 2 + k.
// Sheet 'buffs': 16x16 HUD icons in the same order, for the active-buff row under the HP bar.
// Sheet 'chest': 32x32 loot chest dropped by elites: closed, shaking, opening, open.

// 9x9 signs. a = main color, b = light, w = white or a special highlight.
const SIGNS: Record<string, Grid> = {
  piercing: part(`
.........
.....a...
.....ba..
aaaaaabba
bbbbbbbbw
aaaaaabba
.....ba..
.....a...
.........
`),
  magnet: part(`
..aaaaa..
.abbbbba.
abba.abba
aba...aba
aba...aba
aba...aba
www...www
www...www
.........
`),
  aegis: part(`
aaaaaaaaa
abbbwbbba
abbbwbbba
awwwwwwwa
abbbwbbba
.abbwbba.
.abbwbba.
..abwba..
...aaa...
`),
};

const TYPES: Array<{ key: string; a: string; b: string; w: string }> = [
  { key: 'magnet', a: 'R', b: 'S', w: 'o' },
  { key: 'aegis', a: ')', b: '!', w: 'w' },
  { key: 'piercing', a: 'n', b: 'o', w: 'w' },
];

const STONE = ':;-=+*';

function sign(t: (typeof TYPES)[number]): Grid {
  return recolor(SIGNS[t.key], { a: t.a, b: t.b, w: t.w });
}

function shrine(ti: number, k: number): Grid {
  const t = TYPES[ti];
  const c = blank(32, 32);

  // round stone base with a ring of old runes
  ball(c, 16, 26.5, 10, 4, STONE, -0.1);
  ring(c, 16, 26.5, 8.5, 3.2, 1, '(');
  dots(c, [[9, 26, ')'], [13, 29, ')'], [19, 29, ')'], [23, 26, ')'], [16, 24, '(']]);
  if (k === 1) dots(c, [[9, 26, '!'], [19, 29, '!']]);

  // short pedestal
  const shade = ['=', '+', '=', '=', '-', '-', ';'];
  for (let i = 0; i < 7; i++) line(c, 13 + i, 17, 13 + i, 25, shade[i]);
  line(c, 12, 25, 20, 25, '-');
  line(c, 13, 24, 19, 24, ';', false, '-=+');
  rect(c, 12, 15, 20, 16, '=');
  line(c, 12, 15, 20, 15, '*');
  line(c, 11, 16, 21, 16, '-');
  // carved rune on the front, lit in the shrine's color
  dots(c, [[16, 19, t.a], [15, 20, t.a], [17, 20, t.a], [16, 21, t.b], [16, 22, t.a]]);
  // the sign's light on the pedestal top
  dots(c, [[14, 15, t.a], [15, 15, t.b], [16, 15, t.b], [17, 15, t.a]]);

  // floating sign, bobbing
  const top = 3 + k;
  stamp(c, sign(t), 12, top);
  // sparkles around it
  const sp: Array<[number, number]> = k === 0 ? [[9, 5], [23, 9], [21, 3]] : [[10, 10], [22, 5], [11, 2]];
  for (const [x, y] of sp) put(c, x, y, t.b);
  return toGrid(c);
}

function icon(ti: number): Grid {
  const t = TYPES[ti];
  const c = blank(16, 16);
  // dark rounded tile with a border in the buff's color
  rect(c, 1, 0, 14, 15, 'π');
  rect(c, 0, 1, 15, 14, 'π');
  line(c, 1, 0, 14, 0, t.a);
  line(c, 1, 15, 14, 15, t.a);
  line(c, 0, 1, 0, 14, t.a);
  line(c, 15, 1, 15, 14, t.a);
  rect(c, 1, 1, 14, 1, 'ρ');
  stamp(c, sign(t), 3, 4);
  return toGrid(c);
}

export const SHRINES: SheetDef = {
  name: 'shrines',
  frameW: 32,
  frameH: 32,
  frames: TYPES.flatMap((_, i) => [shrine(i, 0), shrine(i, 1)]),
};

export const BUFF_ICONS: SheetDef = {
  name: 'buffs',
  frameW: 16,
  frameH: 16,
  outline: false,
  frames: TYPES.map((_, i) => icon(i)),
};

// ---------- loot chest ----------

const WOOD = 'lLk';

function chest(frame: number): Grid {
  const c = blank(32, 32);
  const tilt = frame === 1 ? 1 : 0; // shaking: shifted a pixel
  const x0 = 8 + tilt;

  // body
  ball(c, 16 + tilt, 24, 8.5, 5.5, WOOD, -0.05);
  rect(c, x0, 21, x0 + 15, 28, 'L');
  line(c, x0, 21, x0, 28, 'l');
  line(c, x0 + 15, 21, x0 + 15, 28, 'l');
  for (let x = x0 + 1; x < x0 + 15; x++) if (x % 3 === 0) line(c, x, 22, x, 27, 'l');
  line(c, x0, 28, x0 + 15, 28, 'a');
  // iron bands and gold corners
  for (const bx of [x0 + 3, x0 + 12]) line(c, bx, 21, bx, 28, 'm');
  dots(c, [[x0, 21, '6'], [x0 + 15, 21, '6'], [x0, 28, '$'], [x0 + 15, 28, '$']]);

  if (frame <= 1) {
    // closed lid: a rounded top
    ball(c, 16 + tilt, 19, 8.4, 4, WOOD, 0.05);
    for (let x = x0; x <= x0 + 15; x++) put(c, x, 20, 'l');
    for (const bx of [x0 + 3, x0 + 12]) line(c, bx, 15, bx, 20, 'n');
    // lock
    rect(c, x0 + 7, 19, x0 + 8, 22, '6');
    dots(c, [[x0 + 7, 19, '7'], [x0 + 8, 21, '$'], [x0 + 7, 21, '1']]);
    if (frame === 1) {
      // rattling: a glint from the gap and little dust marks
      line(c, x0 + 2, 20, x0 + 13, 20, '7');
      dots(c, [[x0 - 2, 26, '='], [x0 + 17, 25, '='], [x0 - 1, 28, '+']]);
    }
  } else {
    // lid swung back, inside glowing with gold
    rect(c, x0 + 1, 19, x0 + 14, 21, 'h');
    dots(c, [[x0 + 3, 20, '7'], [x0 + 5, 20, '@'], [x0 + 6, 19, '7'], [x0 + 9, 20, '6'], [x0 + 10, 19, '7'], [x0 + 12, 20, '@']]);
    // half open: the lid tilted up; fully open: swung back, only its edge shows
    const lidTop = frame === 2 ? 14 : 16;
    const lidH = frame === 2 ? 4 : 2;
    rect(c, x0 + 1, lidTop, x0 + 14, lidTop + lidH, 'L');
    line(c, x0 + 1, lidTop, x0 + 14, lidTop, 'k');
    line(c, x0 + 1, lidTop + lidH, x0 + 14, lidTop + lidH, 'l');
    for (const bx of [x0 + 3, x0 + 12]) line(c, bx, lidTop, bx, lidTop + lidH, 'n');
    if (frame === 3) {
      // light pouring out, coins jumping
      for (const [x, y] of [[x0 + 4, 9], [x0 + 7, 7], [x0 + 11, 8], [x0 + 8, 4], [x0 + 3, 5], [x0 + 13, 4]] as Array<[number, number]>) {
        put(c, x, y, '@');
      }
      line(c, x0 + 5, 15, x0 + 4, 11, '7');
      line(c, x0 + 8, 15, x0 + 8, 9, '@');
      line(c, x0 + 11, 15, x0 + 12, 11, '7');
      dots(c, [[x0 + 2, 10, '6'], [x0 + 2, 11, '7'], [x0 + 14, 7, '6'], [x0 + 14, 8, '7']]);
    }
  }
  return toGrid(c);
}

export const CHEST: SheetDef = { name: 'chest', frameW: 32, frameH: 32, frames: [0, 1, 2, 3].map(chest) };
