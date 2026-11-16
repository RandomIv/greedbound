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
