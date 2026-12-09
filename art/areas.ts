import { ball, blank, dots, toGrid } from './lib.ts';
import type { Grid, SheetDef } from './lib.ts';
import { disc, line, poly, put, rect, remap, ring, rng } from './kit.ts';
import type { Cells } from './kit.ts';

// The three layers of the Pit: dirt (waves 1-5), stone caves (6-10), volcano (11-15).
// For each: 16x16 floor tiles that repeat seamlessly, 16x16 decorations,
// plus the seal carvings (32x32) and the seal itself (64x64) for the twist.

const STONE = ':;-=+*';
const BONE = 'ζηθw';

// ---------- dirt floor ----------

function dirtTile(seed: number): Cells {
  const c = blank(16, 16);
  const r = rng(seed);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) c[y][x] = '{';
  // bumps (lit top left, shadow under) and dents (the other way round)
  for (let i = 0; i < 18; i++) {
    const x = Math.floor(r() * 16);
    const y = Math.floor(r() * 16);
    if (r() < 0.6) {
      put(c, x, y, '}', true);
      put(c, x + 1, y, r() < 0.5 ? '}' : '<', true);
      put(c, x, y + 1, ']', true);
      put(c, x + 1, y + 1, ']', true);
    } else {
      put(c, x, y, ']', true);
      put(c, x + 1, y + 1, '}', true);
    }
  }
  // grit
  for (let i = 0; i < 10; i++) put(c, Math.floor(r() * 16), Math.floor(r() * 16), r() < 0.5 ? '[' : '<', true);
  return c;
}

function pebble(c: Cells, x: number, y: number, big: boolean): void {
  put(c, x, y, '+', true);
  put(c, x + 1, y, big ? '=' : '-', true);
  put(c, x, y + 1, '=', true);
  put(c, x + 1, y + 1, '-', true);
  put(c, x, y + 2, ']', true);
  put(c, x + 1, y + 2, '[', true);
  put(c, x + 2, y + 1, ']', true);
  if (big) {
    put(c, x + 2, y, '=', true);
    put(c, x + 2, y + 1, '-', true);
    put(c, x + 3, y + 1, ']', true);
    put(c, x + 2, y + 2, '[', true);
    put(c, x - 1, y, '*', true);
  }
}

const DIRT_PLAIN = dirtTile(5);
const DIRT_PEBBLES = (() => {
  const c = dirtTile(17);
  pebble(c, 3, 4, true);
  pebble(c, 11, 9, false);
  pebble(c, 6, 12, false);
  return c;
})();
const DIRT_ROOTS = (() => {
  const c = dirtTile(29);
  // a root that surfaces and dives back in, wrapping across the tile edge
  const path: Array<[number, number]> = [[-2, 9], [3, 7], [7, 7], [10, 9], [14, 8], [18, 6]];
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, ay] = path[i];
    const [bx, by] = path[i + 1];
    line(c, ax, ay + 1, bx, by + 1, ']', true);
    line(c, ax, ay, bx, by, 'l', true);
    line(c, ax, ay - 1, bx, by - 1, 'L', true);
  }
  // a thin side root
  line(c, 7, 8, 9, 13, 'L', true);
  line(c, 8, 8, 10, 13, ']', true);
  dots(c, [[10, 14, ']'], [9, 14, '[']]);
  return c;
})();
const DIRT_CRACKED = (() => {
  const c = dirtTile(41);
  // dry cracks: dark line with a lit lip under it
  const cracks: Array<Array<[number, number]>> = [
    [[2, 3], [6, 6], [6, 10], [10, 13]],
    [[6, 6], [11, 5], [14, 2]],
  ];
  for (const path of cracks) {
    for (let i = 0; i < path.length - 1; i++) {
      line(c, path[i][0], path[i][1] + 1, path[i + 1][0], path[i + 1][1] + 1, '}', true);
      line(c, path[i][0], path[i][1], path[i + 1][0], path[i + 1][1], '[', true);
    }
  }
  // a little dry grass
  dots(c, [[12, 11, '$'], [13, 10, '6'], [13, 11, '$'], [14, 9, '6'], [11, 10, '6'], [12, 12, ']'], [13, 12, ']']]);
  return c;
})();

export const FLOOR_DIRT: SheetDef = {
  name: 'floor-dirt',
  frameW: 16,
  frameH: 16,
  outline: false,
  frames: [DIRT_PLAIN, DIRT_PEBBLES, DIRT_ROOTS, DIRT_CRACKED].map(toGrid),
};

// ---------- cave floor ----------

/** Cobblestones from a seeded scatter of stone centres (wraps around the tile edges). */
function caveTile(seed: number, stones: number): { c: Cells; gap: boolean[][] } {
  const c = blank(16, 16);
  const r = rng(seed);
  const pts = Array.from({ length: stones }, () => [r() * 16, r() * 16]);
  const wrapD = (a: number, b: number) => {
    const d = Math.abs(a - b);
    return Math.min(d, 16 - d);
  };
  const gap: boolean[][] = [];
  for (let y = 0; y < 16; y++) {
    gap.push([]);
    for (let x = 0; x < 16; x++) {
      const ds = pts.map(([px, py]) => Math.hypot(wrapD(x + 0.5, px), wrapD(y + 0.5, py))).sort((a, b) => a - b);
      gap[y].push(ds[1] - ds[0] < 1.1);
    }
  }
  const g = (x: number, y: number) => gap[(y + 16) % 16][(x + 16) % 16];
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (gap[y][x]) c[y][x] = '?';
      else if (g(x, y - 1) || g(x - 1, y)) c[y][x] = '`';
      else if (g(x, y + 1) || g(x + 1, y)) c[y][x] = '%';
      else c[y][x] = r() < 0.08 ? '%' : '_';
    }
  }
  // wet glints on the lit edges
  for (let i = 0; i < 5; i++) {
    const x = Math.floor(r() * 16);
    const y = Math.floor(r() * 16);
    if (c[y][x] === '`') c[y][x] = ',';
  }
  return { c, gap };
}

const CAVE_COBBLE = caveTile(3, 5).c;
const CAVE_PUDDLE = (() => {
  const { c } = caveTile(8, 5);
  disc(c, 8, 9, 5.5, 3.6, '?');
  disc(c, 8, 9, 4.6, 2.8, 'q');
  // reflection: lighter band on the far (top) side, glints
  line(c, 5, 7, 10, 7, 'p', false, 'q');
  dots(c, [[6, 8, 'p'], [11, 8, ','], [9, 10, ','], [7, 11, 'p']]);
  return c;
})();
const CAVE_MOSS = (() => {
  const { c, gap } = caveTile(14, 5);
  const r = rng(99);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const near = Math.hypot(x - 6, y - 9) < 6.5;
      if (gap[y][x] && near) c[y][x] = r() < 0.4 ? '2' : 'W';
      else if (near && r() < 0.18) c[y][x] = 'W';
    }
  }
  return c;
})();
const CAVE_GRASS = (() => {
  const { c } = caveTile(21, 4);
  const tuft = (x: number, y: number) =>
    dots(c, [
      [x, y, '2'], [x - 1, y - 1, '2'], [x - 1, y - 2, 'j'], [x + 1, y - 1, 'W'],
      [x + 1, y - 2, '2'], [x + 2, y - 3, 'j'], [x, y - 2, 'W'], [x, y + 1, '?'], [x + 1, y, '?'],
    ]);
  tuft(4, 6);
  tuft(10, 12);
  tuft(12, 5);
  return c;
})();

export const FLOOR_CAVE: SheetDef = {
  name: 'floor-cave',
  frameW: 16,
  frameH: 16,
  outline: false,
  frames: [CAVE_COBBLE, CAVE_PUDDLE, CAVE_MOSS, CAVE_GRASS].map(toGrid),
};

// ---------- decorations, 16x16 ----------

function rock(c: Cells, ramp: string, veins = false): void {
  ball(c, 7, 10, 5.6, 4.4, ramp, -0.05);
  ball(c, 11.5, 11.5, 3.4, 2.8, ramp, -0.12);
  line(c, 5, 8, 7, 11, ramp[1]);
  dots(c, [[4, 7, ramp[ramp.length - 1]], [5, 7, ramp[ramp.length - 1]], [10, 10, ramp[ramp.length - 2]]]);
  if (veins) {
    line(c, 4, 12, 7, 9, '~');
    line(c, 7, 9, 9, 10, '^');
    line(c, 11, 13, 13, 11, '~');
    dots(c, [[8, 9, '@']]);
  }
}

function skull(c: Cells, x: number, y: number, ramp: string): void {
  ball(c, x, y, 4, 3.6, ramp, 0.08);
  rect(c, x - 2, y + 2, x + 1, y + 4, ramp[1]);
  line(c, x - 2, y + 3, x + 1, y + 3, ramp[2]);
  dots(c, [
    [x - 2, y, '0'], [x - 1, y, '0'], [x - 2, y + 1, ramp[0]],
    [x + 1, y, '0'], [x + 2, y, '0'], [x + 2, y + 1, ramp[0]],
    [x, y + 2, ramp[0]],
    [x - 2, y + 4, ramp[0]], [x, y + 4, ramp[0]],
    [x - 2, y - 2, 'w'], [x - 1, y - 3, 'w'],
  ]);
}

const DECO_DIRT: Cells[] = [
  // rock
  (() => {
    const c = blank(16, 16);
    rock(c, STONE);
    return c;
  })(),
  // root arch sticking out of the ground
  (() => {
    const c = blank(16, 16);
    for (let a = 0; a <= 20; a++) {
      const t = (a / 20) * Math.PI;
      const x = 8 - Math.cos(t) * 5.5;
      const y = 13 - Math.sin(t) * 7;
      put(c, Math.round(x), Math.round(y), 'L');
      put(c, Math.round(x) + 1, Math.round(y), 'l');
      put(c, Math.round(x) - 1, Math.round(y), 'k');
    }
    line(c, 9, 13, 12, 9, 'L');
    line(c, 10, 13, 13, 9, 'l');
    dots(c, [[1, 14, '}'], [2, 14, '<'], [3, 14, '}'], [13, 14, '}'], [14, 14, ']'], [12, 14, '<'], [13, 8, 'k']]);
    return c;
  })(),
  // half-buried skull
  (() => {
    const c = blank(16, 16);
    skull(c, 8, 8, BONE);
    rect(c, 3, 12, 13, 13, '}');
    dots(c, [[3, 12, '<'], [4, 12, '<'], [8, 12, '<'], [12, 13, ']'], [13, 13, ']'], [2, 13, '}'], [14, 13, ']']]);
    return c;
  })(),
  // an old miner's pickaxe stuck in the ground
  (() => {
    const c = blank(16, 16);
    line(c, 5, 14, 10, 4, 'L');
    line(c, 6, 14, 11, 4, 'l');
    line(c, 4, 13, 9, 4, 'k');
    // iron head, curved
    const head: Array<[number, number]> = [[5, 2], [7, 1], [10, 2], [12, 3], [14, 6]];
    for (let i = 0; i < head.length - 1; i++) {
      line(c, head[i][0], head[i][1], head[i + 1][0], head[i + 1][1], 'n');
      line(c, head[i][0], head[i][1] + 1, head[i + 1][0], head[i + 1][1] + 1, 'm');
    }
    dots(c, [[7, 1, 'o'], [8, 1, 'o'], [14, 7, 'm'], [5, 3, 'm'], [10, 3, '$'], [11, 3, '$']]);
    rect(c, 3, 14, 9, 14, '}');
    dots(c, [[4, 14, '<'], [9, 14, ']']]);
    return c;
  })(),
  // dry grass tuft (flat)
  (() => {
    const c = blank(16, 16);
    const blades: Array<[number, number, number, number]> = [
      [5, 12, 3, 5], [7, 12, 7, 4], [9, 12, 11, 5], [6, 12, 5, 7], [10, 12, 13, 8], [8, 12, 9, 6],
    ];
    for (const [x0, y0, x1, y1] of blades) {
      line(c, x0, y0, x1, y1, '6');
      put(c, x1, y1, '7');
    }
    line(c, 4, 12, 11, 12, '$');
    return c;
  })(),
];

export const DECO_DIRT_SHEET: SheetDef = { name: 'deco-dirt', frameW: 16, frameH: 16, flat: [4], frames: DECO_DIRT.map(toGrid) };

const CAVE_STONE = '?%_`,';

const DECO_CAVE: Cells[] = [
  // stalagmite with a wet tip
  (() => {
    const c = blank(16, 16);
    disc(c, 8, 14, 5.5, 1.6, '%');
    poly(c, [[3, 15], [7, 1], [9, 1], [13, 15]], '`');
    remap(c, (x, y) => x < 8 - (15 - y) * 0.12, { '`': ',' });
    remap(c, (x, y) => x > 9 + (y - 1) * 0.05, { '`': '_' });
    line(c, 6, 5, 4, 14, 'o', false, ',');
    dots(c, [[7, 1, 'p'], [8, 2, ','], [6, 9, '?'], [10, 7, '?'], [9, 11, '?'], [8, 1, '`']]);
    return c;
  })(),
  // glowing mushrooms
  (() => {
    const c = blank(16, 16);
    const shroom = (x: number, y: number, r: number, h: number) => {
      rect(c, x, y, x, y + h, 'θ');
      put(c, x + 1, y + h, 'η');
      ball(c, x + 0.5, y, r, r * 0.7, 'VPQU', 0.1);
      put(c, Math.round(x - r / 2), y - 1, 'w');
    };
    shroom(5, 7, 3.4, 6);
    shroom(11, 10, 2.4, 4);
    shroom(8, 12, 1.8, 2);
    return c;
  })(),
  // crystal cluster
  (() => {
    const c = blank(16, 16);
    const shard = (pts: Array<[number, number]>, lit: number) => {
      poly(c, pts, 'P');
      remap(c, (x) => x < lit, { P: 'U' });
    };
    shard([[2, 14], [3, 7], [5, 5], [6, 14]], 4);
    shard([[5, 14], [7, 2], [9, 1], [10, 14]], 8);
    shard([[9, 14], [12, 6], [14, 8], [13, 14]], 12);
    dots(c, [[8, 2, 'w'], [7, 4, 'w'], [4, 7, 'w'], [12, 7, 'U']]);
    rect(c, 2, 14, 13, 14, 'V');
    return c;
  })(),
  // puddle (flat)
  (() => {
    const c = blank(16, 16);
    disc(c, 8, 9, 7, 4.5, '?');
    disc(c, 8, 9, 6, 3.6, 'q');
    line(c, 4, 7, 11, 6, 'p', false, 'q');
    dots(c, [[5, 7, ','], [12, 9, 'p'], [9, 11, ','], [6, 10, 'p']]);
    return c;
  })(),
  // moss patch (flat)
  (() => {
    const c = blank(16, 16);
    const r = rng(7);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const d = Math.hypot((x - 8) / 7, (y - 8) / 5) + (r() - 0.5) * 0.35;
        if (d < 1) c[y][x] = d < 0.55 && r() < 0.5 ? '2' : 'W';
      }
    }
    dots(c, [[6, 5, 'j'], [9, 6, 'j'], [5, 8, 'j']]);
    return c;
  })(),
];

export const DECO_CAVE_SHEET: SheetDef = { name: 'deco-cave', frameW: 16, frameH: 16, flat: [3, 4], frames: DECO_CAVE.map(toGrid) };

const OBSIDIAN = 'οπρστ';

const DECO_VOLCANO: Cells[] = [
  // obsidian rock with lava veins
  (() => {
    const c = blank(16, 16);
    rock(c, OBSIDIAN, true);
    return c;
  })(),
  // pile of bones
  (() => {
    const c = blank(16, 16);
    const bone = (x0: number, y0: number, x1: number, y1: number) => {
      line(c, x0, y0 + 1, x1, y1 + 1, 'η');
      line(c, x0, y0, x1, y1, 'θ');
      dots(c, [[x0 - 1, y0, 'θ'], [x0, y0 - 1, 'w'], [x1 + 1, y1, 'θ'], [x1, y1 - 1, 'w']]);
    };
    bone(3, 13, 12, 11);
    bone(4, 10, 10, 13);
    skull(c, 9, 7, BONE);
    bone(2, 9, 6, 7);
    return c;
  })(),
  // ember vent in the floor (flat)
  (() => {
    const c = blank(16, 16);
    disc(c, 8, 8, 6, 4.5, '+');
    disc(c, 8, 8, 4.5, 3.2, ':');
    disc(c, 8, 8.5, 3.2, 2, '~');
    disc(c, 8, 8.5, 2, 1.2, '^');
    dots(c, [[8, 8, '@'], [7, 9, '@'], [3, 5, '='], [12, 12, '='], [4, 11, '~'], [13, 5, '^']]);
    return c;
  })(),
];

export const DECO_VOLCANO_SHEET: SheetDef = { name: 'deco-volcano', frameW: 16, frameH: 16, flat: [2], frames: DECO_VOLCANO.map(toGrid) };

// ---------- seal carvings, 32x32 ----------
// They get clearer the deeper you go: a faint symbol in the dirt, a carved scene in the caves,
// a glowing pillar in the volcano.

/** The seal symbol: a ring with four ticks and an eye in the middle. */
function sealMark(c: Cells, cx: number, cy: number, r: number, ch: string, eye: string): void {
  ring(c, cx, cy, r, r * 0.8, 1, ch);
  dots(c, [
    [cx, Math.round(cy - r * 0.8) - 1, ch], [cx, Math.round(cy + r * 0.8), ch],
    [Math.round(cx - r) - 1, cy, ch], [Math.round(cx + r), cy, ch],
    [cx - 1, cy, eye], [cx, cy, eye], [cx, cy - 1, eye],
  ]);
}

const CARVINGS: Cells[] = [
  // dirt: a weathered tablet sticking out of the ground, symbol barely visible
  (() => {
    const c = blank(32, 32);
    poly(c, [[9, 27], [9, 9], [12, 5], [19, 4], [22, 8], [23, 27]], '-');
    remap(c, (x, y) => x + y * 0.3 < 15, { '-': '=' });
    remap(c, (x) => x > 20, { '-': ';' });
    line(c, 11, 6, 18, 5, '+');
    line(c, 10, 9, 10, 25, '+');
    sealMark(c, 16, 15, 4.5, '(', '(');
    line(c, 12, 21, 20, 21, ':');
    line(c, 12, 23, 18, 23, ':');
    // chips and a crack
    line(c, 20, 6, 18, 12, ':');
    dots(c, [[22, 9, '.'], [22, 10, '.'], [9, 12, '.']]);
    // dirt mound and grass around the base
    disc(c, 16, 28, 11, 3.5, '{');
    disc(c, 15, 27, 8, 1.8, '}');
    dots(c, [[8, 27, '<'], [11, 26, '<'], [22, 27, ']'], [24, 28, ']'], [7, 25, '6'], [6, 24, '$'], [24, 25, '6'], [25, 24, '6']]);
    return c;
  })(),
  // caves: a fallen slab showing tall figures standing in a ring around the seal
  (() => {
    const c = blank(32, 32);
    poly(c, [[3, 12], [27, 8], [30, 22], [5, 27]], '_');
    poly(c, [[5, 27], [30, 22], [30, 25], [5, 30]], '%');
    remap(c, (x, y) => x + y < 24, { _: '`' });
    line(c, 3, 12, 27, 8, ',');
    sealMark(c, 16, 17, 4, ')', '!');
    // four guardians around it, carved
    const fig = (x: number, y: number) => dots(c, [[x, y, '('], [x, y + 1, '('], [x - 1, y + 1, '('], [x + 1, y + 1, '('], [x, y + 2, '('], [x, y - 1, '(']]);
    fig(9, 14);
    fig(23, 12);
    fig(10, 21);
    fig(23, 19);
    // moss on the edges
    dots(c, [[4, 13, 'W'], [5, 13, '2'], [4, 14, 'W'], [26, 9, 'W'], [27, 9, '2'], [6, 26, 'W'], [7, 26, '2'], [29, 21, 'W']]);
    return c;
  })(),
  // volcano: a broken pillar with a glowing rune column
  (() => {
    const c = blank(32, 32);
    disc(c, 16, 27, 9, 3, ';');
    rect(c, 11, 8, 21, 26, '-');
    remap(c, (x) => x < 14, { '-': '=' });
    remap(c, (x) => x > 19, { '-': ';' });
    line(c, 12, 8, 12, 26, '+');
    // broken top
    poly(c, [[11, 9], [13, 5], [15, 7], [17, 3], [19, 6], [21, 5], [21, 9]], '-');
    remap(c, (x, y) => y < 9 && x < 15, { '-': '=' });
    dots(c, [[17, 3, '+'], [13, 5, '+']]);
    // rune column
    for (let y = 11; y <= 23; y += 4) {
      dots(c, [[16, y, '!'], [15, y + 1, ')'], [16, y + 1, ')'], [17, y + 1, ')'], [16, y + 2, ')']]);
    }
    line(c, 14, 10, 14, 24, '(');
    line(c, 18, 10, 18, 24, '(');
    // lava glow at the foot
    dots(c, [[8, 27, '~'], [9, 28, '^'], [23, 27, '~'], [24, 26, '~'], [22, 28, '^']]);
    return c;
  })(),
];

export const CARVINGS_SHEET: SheetDef = { name: 'carvings', frameW: 32, frameH: 32, frames: CARVINGS.map(toGrid) };

// ---------- the seal, 64x64 ----------
// Set into the volcano floor. Frames 0-3: whole, after boss 1, after boss 2, broken.

function seal(stage: number): Grid {
  const c = blank(64, 64);
  const cx = 32;
  const cy = 32;
  disc(c, cx, cy, 30, 24, ';');
  ring(c, cx, cy, 30, 24, 2, '=');
  ring(c, cx, cy, 30, 24, 1, '+');
  disc(c, cx, cy, 25, 19.5, ':');
  const glow = stage < 3 ? ')' : '(';
  const bright = stage < 3 ? '!' : ')';
  ring(c, cx, cy, 23, 18, 1, glow);
  ring(c, cx, cy, 16, 12.5, 1, glow);
  // rune marks between the rings
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const x = cx + Math.cos(a) * 19.5;
    const y = cy + Math.sin(a) * 15.2;
    put(c, Math.round(x), Math.round(y), i % 4 === 0 ? bright : glow);
    if (i % 2 === 0) put(c, Math.round(x), Math.round(y) - 1, glow);
  }
  // the eye in the middle
  disc(c, cx, cy, 7, 4, glow);
  disc(c, cx, cy, 5.5, 2.8, ':');
  disc(c, cx, cy, 2, 2.2, stage < 3 ? glow : '~');
  put(c, cx - 1, cy - 1, bright);
  // cracks with heat leaking through, one more per boss
  const cracks: Array<Array<[number, number]>> = [
    [[32, 32], [38, 27], [44, 26], [50, 20], [55, 17]],
    [[32, 32], [27, 38], [22, 41], [18, 47], [12, 49]],
    [[32, 32], [36, 39], [41, 42], [43, 50], [48, 54]],
    [[32, 32], [25, 27], [19, 24], [13, 18]],
  ];
  const count = stage === 0 ? 0 : stage === 1 ? 1 : stage === 2 ? 2 : 4;
  for (let k = 0; k < count; k++) {
    const path = cracks[k];
    for (let i = 0; i < path.length - 1; i++) {
      line(c, path[i][0], path[i][1] + 1, path[i + 1][0], path[i + 1][1] + 1, '~');
      line(c, path[i][0], path[i][1], path[i + 1][0], path[i + 1][1], i < 2 ? '@' : '^');
    }
  }
  if (stage === 3) {
    // the middle has caved in
    disc(c, cx, cy, 6, 4.5, '~');
    disc(c, cx, cy, 4, 3, '^');
    disc(c, cx, cy, 2, 1.5, '@');
  }
  return toGrid(c);
}

export const SEAL: SheetDef = { name: 'seal', frameW: 64, frameH: 64, outline: false, frames: [0, 1, 2, 3].map(seal) };
