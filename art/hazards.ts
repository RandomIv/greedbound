import { blank, dots, toGrid } from './lib.ts';
import type { Grid, SheetDef } from './lib.ts';
import { disc, line, put, rect, rng } from './kit.ts';

// One hazard per layer:
//   dirt    - a black powder barrel left by old miners (idle, fuse lit) + its explosion
//   caves   - an ancient spike trap (hidden, warning, half up, full up)
//   volcano - a lava pool (4-frame bubbling loop)

// ---------- powder barrel, 16x16 ----------

function barrel(fuse: number): Grid {
  const c = blank(16, 16);
  // body: bulging staves, lit from the left
  for (let y = 4; y <= 14; y++) {
    const half = 4.6 + 0.9 * Math.sin((Math.PI * (y - 4)) / 10);
    const x0 = Math.round(8 - half);
    const x1 = Math.round(7.5 + half);
    for (let x = x0; x <= x1; x++) {
      const t = (x - x0) / (x1 - x0);
      c[y][x] = t < 0.18 ? 'k' : t < 0.55 ? 'L' : t < 0.85 ? 'l' : '1';
    }
  }
  // stave lines
  for (const x of [6, 9]) line(c, x, 5, x, 13, 'l', false, 'kL');
  // iron hoops
  for (const y of [6, 12]) {
    line(c, 3, y, 12, y, 'm', false, 'kLl1');
    put(c, 4, y, 'o');
    put(c, 5, y, 'n');
  }
  // lid
  disc(c, 8, 4, 4.8, 1.7, 'd');
  disc(c, 8.4, 4.2, 3.4, 1, 'c');
  dots(c, [[5, 3, 'e'], [6, 3, 'e']]);
  // painted warning mark
  dots(c, [[7, 8, 'S'], [9, 8, 'S'], [8, 9, 'S'], [7, 10, 'S'], [9, 10, 'S']]);
  // fuse and spark
  dots(c, [[9, 3, 'η'], [10, 2, 'η'], [10, 1, 'θ']]);
  if (fuse >= 1) dots(c, [[10, 0, '@'], [11, 1, '^'], [9, 0, '~']]);
  if (fuse >= 2) dots(c, [[11, 0, 'w'], [12, 1, '~'], [9, 1, '^'], [12, 0, '^']]);
  return toGrid(c);
}

export const BARREL: SheetDef = { name: 'barrel', frameW: 16, frameH: 16, frames: [barrel(0), barrel(1), barrel(2)] };

// ---------- explosion, 32x32, 6 frames ----------

function boom(k: number): Grid {
  const c = blank(32, 32);
  const r = rng(11 + k * 7);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const dx = x + 0.5 - 16;
      const dy = y + 0.5 - 17;
      const a = Math.atan2(dy, dx);
      const d = Math.hypot(dx, dy) + Math.sin(a * 3 + k) * 0.7 + Math.sin(a * 7 + k * 2) * 0.5 + (r() - 0.5) * 1.1;
      const v = r();
      if (k === 0) {
        if (d < 4) c[y][x] = 'w';
        else if (d < 6.5) c[y][x] = '@';
        else if (d < 8 && v < 0.6) c[y][x] = '^';
      } else if (k === 1) {
        if (d < 5) c[y][x] = 'w';
        else if (d < 8) c[y][x] = '@';
        else if (d < 11) c[y][x] = '^';
        else if (d < 13) c[y][x] = '~';
        else if (d < 14 && v < 0.4) c[y][x] = '~';
      } else if (k === 2) {
        if (d < 4) c[y][x] = '@';
        else if (d < 8) c[y][x] = '^';
        else if (d < 11) c[y][x] = v < 0.7 ? '~' : '&';
        else if (d < 14) c[y][x] = v < 0.5 ? '+' : '=';
      } else if (k === 3) {
        if (d < 5 && v < 0.25) c[y][x] = '~';
        else if (d < 13) c[y][x] = v < 0.45 ? '=' : v < 0.75 ? '+' : '*';
        else if (d < 15 && v < 0.4) c[y][x] = '=';
      } else if (k === 4) {
        if (d > 4 && d < 15 && v < 0.5) c[y][x] = v < 0.3 ? '=' : '+';
      } else if (d > 8 && d < 15.5 && v < 0.16) c[y][x] = '=';
    }
  }
  // flying debris
  if (k >= 1 && k <= 3) {
    const s = rng(5);
    for (let i = 0; i < 7; i++) {
      const a = s() * Math.PI * 2;
      const dist = 9 + k * 2.5 + s() * 2;
      put(c, Math.round(16 + Math.cos(a) * dist), Math.round(17 + Math.sin(a) * dist), k < 3 ? '^' : '~');
      put(c, Math.round(16 + Math.cos(a) * (dist - 1)), Math.round(17 + Math.sin(a) * (dist - 1)), 'L');
    }
  }
  return toGrid(c);
}

export const EXPLOSION: SheetDef = { name: 'explosion', frameW: 32, frameH: 32, outline: false, frames: [0, 1, 2, 3, 4, 5].map(boom) };

// ---------- spike trap, 16x16 ----------
// An old iron plate set into the cave floor. 0 hidden, 1 warning (tips glint), 2 half up, 3 up.

const HOLES: Array<[number, number]> = [];
for (const y of [9, 12, 15]) for (const x of [3, 7, 11]) HOLES.push([x + (y === 12 ? 1 : 0), y]);

function spikes(stage: number): Grid {
  const c = blank(16, 16);
  // plate
  rect(c, 1, 7, 14, 15, '`');
  rect(c, 2, 8, 13, 15, '_');
  for (let x = 1; x <= 14; x++) c[7][x] = ',';
  for (let y = 7; y <= 15; y++) c[y][1] = c[y][1] === ',' ? ',' : '`';
  for (let y = 8; y <= 15; y++) c[y][14] = '%';
  // faint rune lines from the old builders
  line(c, 3, 11, 12, 11, '(', false, '_');
  line(c, 3, 14, 12, 14, '(', false, '_');
  // holes, then spikes rising out of them
  const height = [0, 0, 2, 5][stage];
  for (const [x, y] of HOLES) {
    put(c, x, y - 1, '?');
    put(c, x + 1, y - 1, '?');
    put(c, x, y, '%');
    put(c, x + 1, y, '?');
    if (stage === 1) {
      put(c, x, y - 1, 'o');
      put(c, x + 1, y - 1, 'n');
    }
    if (height > 0) {
      for (let h = 0; h < height; h++) {
        const yy = y - 1 - h;
        const tip = h === height - 1;
        put(c, x, yy, tip ? 'O' : 'o');
        if (!tip) put(c, x + 1, yy, 'n');
      }
      put(c, x + 1, y - 1, 'm');
    }
  }
  // dark rim so the plate reads on any floor
  for (let x = 0; x <= 15; x++) {
    if (c[6][x] === '.' && x >= 1 && x <= 14) c[6][x] = '?';
  }
  for (let y = 7; y <= 15; y++) {
    if (c[y][0] === '.') c[y][0] = '?';
    if (c[y][15] === '.') c[y][15] = '?';
  }
  return toGrid(c);
}

export const SPIKES: SheetDef = { name: 'spikes', frameW: 16, frameH: 16, outline: false, frames: [0, 1, 2, 3].map(spikes) };

// ---------- lava pool, 32x32, 4-frame loop ----------

function lava(f: number): Grid {
  const c = blank(32, 32);
  const t = (f / 4) * Math.PI * 2;
  const edge = (a: number) => 13 + 1.4 * Math.sin(a * 3) + 0.9 * Math.sin(a * 5 + 1.3);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const dx = x + 0.5 - 16;
      const dy = (y + 0.5 - 16) / 0.72;
      const a = Math.atan2(dy, dx);
      const d = Math.hypot(dx, dy) / edge(a);
      if (d > 1) continue;
      if (d > 0.9) c[y][x] = 'ο';
      else if (d > 0.8) c[y][x] = (x + y) % 3 === 0 ? 'ρ' : 'π';
      else {
        const v = Math.sin(x * 0.55 + t) + Math.sin(y * 0.8 - t * 0.5 + x * 0.2) + Math.sin((x + y) * 0.3 + t * 0.7);
        c[y][x] = v > 1.8 ? '@' : v > 0.7 ? '^' : v > -0.7 ? '&' : v > -2.2 ? '~' : 'x';
        if (d > 0.7) c[y][x] = c[y][x] === '@' ? '^' : '~';
      }
    }
  }
  // bubbles: one grows and pops while another starts
  const bubble = (bx: number, by: number, phase: number) => {
    const p = (f + phase) % 4;
    if (p === 0) dots(c, [[bx, by, '@']]);
    if (p === 1) dots(c, [[bx, by, 'w'], [bx + 1, by, '@'], [bx, by + 1, '^'], [bx + 1, by + 1, '~']]);
    if (p === 2) dots(c, [[bx - 1, by, '~'], [bx + 2, by, '~'], [bx, by - 1, '^'], [bx + 1, by + 1, 'x']]);
  };
  bubble(11, 13, 0);
  bubble(19, 17, 2);
  bubble(15, 20, 1);
  return toGrid(c);
}

export const LAVA: SheetDef = { name: 'lava', frameW: 32, frameH: 32, outline: false, frames: [0, 1, 2, 3].map(lava) };
