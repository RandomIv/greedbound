// Small toolkit for writing pixel art as text grids.
// A grid is an array of rows; each character is a palette key, '.' is transparent.
// In source strings, '|' and spaces are ignored, so rows can be split into 8-column groups.

export type Grid = string[];

export interface SheetDef {
  name: string;
  frameW: number;
  frameH: number;
  frames: Grid[];
  /** Add a dark outline around every shape (default true). */
  outline?: boolean;
  /** Frames that lie flat on the floor (puddles, moss) and get no outline. */
  flat?: number[];
}

export function grid(src: string, w: number, h: number, label = 'grid'): Grid {
  const rows = src
    .split('\n')
    .map((line) => line.replace(/[|\s]/g, ''))
    .filter((line) => line.length > 0);
  if (rows.length !== h) {
    throw new Error(`${label}: expected ${h} rows, got ${rows.length}`);
  }
  rows.forEach((row, i) => {
    if (row.length !== w) {
      throw new Error(`${label}: row ${i} has ${row.length} columns, expected ${w}: "${row}"`);
    }
  });
  return rows;
}

/** Parse a small part (any size) without size checks. */
export function part(src: string): Grid {
  const rows = src
    .split('\n')
    .map((line) => line.replace(/[|\s]/g, ''))
    .filter((line) => line.length > 0);
  const w = Math.max(...rows.map((r) => r.length));
  return rows.map((r) => r.padEnd(w, '.'));
}

export function blank(w: number, h: number): string[][] {
  return Array.from({ length: h }, () => Array.from({ length: w }, () => '.'));
}

export function toCells(g: Grid): string[][] {
  return g.map((row) => row.split(''));
}

export function toGrid(cells: string[][]): Grid {
  return cells.map((row) => row.join(''));
}

/** Copy every non-transparent pixel of src onto dst at (x, y). */
export function stamp(dst: string[][], src: Grid, x: number, y: number): void {
  src.forEach((row, sy) => {
    for (let sx = 0; sx < row.length; sx++) {
      const ch = row[sx];
      if (ch === '.') continue;
      const dy = y + sy;
      const dx = x + sx;
      if (dy < 0 || dy >= dst.length || dx < 0 || dx >= dst[0].length) continue;
      dst[dy][dx] = ch;
    }
  });
}

/** Build a frame by stamping parts in order (later parts draw on top). */
export function compose(w: number, h: number, layers: Array<[Grid, number, number]>): Grid {
  const cells = blank(w, h);
  for (const [g, x, y] of layers) stamp(cells, g, x, y);
  return toGrid(cells);
}

export function shift(g: Grid, dx: number, dy: number): Grid {
  const h = g.length;
  const w = g[0].length;
  const cells = blank(w, h);
  stamp(cells, g, dx, dy);
  return toGrid(cells);
}

export function flipX(g: Grid): Grid {
  return g.map((row) => row.split('').reverse().join(''));
}

/** Swap palette keys, for example to make a variant or a flash frame. */
export function recolor(g: Grid, map: Record<string, string>): Grid {
  return g.map((row) =>
    row
      .split('')
      .map((ch) => map[ch] ?? ch)
      .join(''),
  );
}

/** Replace a rectangular region of g with src (including transparent pixels). */
export function patch(g: Grid, src: Grid, x: number, y: number): Grid {
  const cells = toCells(g);
  src.forEach((row, sy) => {
    for (let sx = 0; sx < row.length; sx++) {
      const dy = y + sy;
      const dx = x + sx;
      if (dy < 0 || dy >= cells.length || dx < 0 || dx >= cells[0].length) continue;
      cells[dy][dx] = row[sx];
    }
  });
  return toGrid(cells);
}

const LIGHT = (() => {
  const v = [-0.55, -0.7, 0.55];
  const len = Math.hypot(v[0], v[1], v[2]);
  return v.map((n) => n / len);
})();

/**
 * Fill an ellipse shaded like a lit ball. `ramp` lists palette keys from dark to light.
 * `bias` brightens (+) or darkens (-) the whole shape.
 */
export function ball(
  cells: string[][],
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  ramp: string,
  bias = 0,
  seam = '',
): void {
  const h = cells.length;
  const w = cells[0].length;
  const inside = (x: number, y: number) => {
    const nx = (x + 0.5 - cx) / rx;
    const ny = (y + 0.5 - cy) / ry;
    return nx * nx + ny * ny <= 1;
  };
  const before = cells.map((row) => row.slice());
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      if (!inside(x, y)) continue;
      const nx = (x + 0.5 - cx) / rx;
      const ny = (y + 0.5 - cy) / ry;
      const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      const lit = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2];
      const t = Math.min(0.999, Math.max(0, (lit + 0.35) / 1.35 + bias));
      cells[y][x] = ramp[Math.floor(t * ramp.length)];
      // a dark crease where this shape overlaps something drawn earlier, on its back (left) side
      if (seam && !inside(x - 1, y) && x - 1 >= 0 && before[y][x - 1] !== '.') {
        cells[y][x] = seam;
      }
    }
  }
}

/** Set single pixels: list of [x, y, key]. */
export function dots(cells: string[][], list: Array<[number, number, string]>): void {
  for (const [x, y, ch] of list) {
    if (y >= 0 && y < cells.length && x >= 0 && x < cells[0].length) cells[y][x] = ch;
  }
}

/** Add a 1-pixel outline around every filled pixel (4-neighbourhood). */
export function outline(g: Grid, ch = '0', skip: string = '#'): Grid {
  const h = g.length;
  const w = g[0].length;
  const cells = toCells(g);
  const filled = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < w && y < h && g[y][x] !== '.' && !skip.includes(g[y][x]);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (g[y][x] !== '.') continue;
      if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) {
        cells[y][x] = ch;
      }
    }
  }
  return toGrid(cells);
}
