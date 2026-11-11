// Extra drawing helpers for the world art (floors, props, hazards, bosses).
// All of them write palette keys into a cell array, like ball() and dots() in lib.ts.

export type Cells = string[][];

/** Seeded random numbers, so the art is the same on every build. */
export function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Set one pixel; with wrap the coordinates wrap around (for tiles that repeat). */
export function put(c: Cells, x: number, y: number, ch: string, wrap = false, only = ''): void {
  const h = c.length;
  const w = c[0].length;
  if (wrap) {
    x = ((x % w) + w) % w;
    y = ((y % h) + h) % h;
  } else if (x < 0 || y < 0 || x >= w || y >= h) return;
  if (only && !only.includes(c[y][x])) return;
  c[y][x] = ch;
}

export function line(c: Cells, x0: number, y0: number, x1: number, y1: number, ch: string, wrap = false, only = ''): void {
  x0 = Math.round(x0);
  y0 = Math.round(y0);
  x1 = Math.round(x1);
  y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    put(c, x0, y0, ch, wrap, only);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x0 += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y0 += sy;
    }
  }
}

/** Flat filled ellipse. */
export function disc(c: Cells, cx: number, cy: number, rx: number, ry: number, ch: string, only = ''): void {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const nx = (x + 0.5 - cx) / rx;
      const ny = (y + 0.5 - cy) / ry;
      if (nx * nx + ny * ny <= 1) put(c, x, y, ch, false, only);
    }
  }
}

/** Ring between two ellipses (outer rx,ry and thickness t). */
export function ring(c: Cells, cx: number, cy: number, rx: number, ry: number, t: number, ch: string, only = ''): void {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const nx = (x + 0.5 - cx) / rx;
      const ny = (y + 0.5 - cy) / ry;
      const ix = (x + 0.5 - cx) / (rx - t);
      const iy = (y + 0.5 - cy) / (ry - t);
      if (nx * nx + ny * ny <= 1 && ix * ix + iy * iy > 1) put(c, x, y, ch, false, only);
    }
  }
}

export function rect(c: Cells, x0: number, y0: number, x1: number, y1: number, ch: string, only = ''): void {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(c, x, y, ch, false, only);
}

/** Filled polygon. */
export function poly(c: Cells, pts: Array<[number, number]>, ch: string, only = ''): void {
  const ys = pts.map((p) => p[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
    for (let x = 0; x < c[0].length; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i];
        const [xj, yj] = pts[j];
        if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) put(c, x, y, ch, false, only);
    }
  }
}

/** Swap keys inside a test region, e.g. darken one side of a shape. */
export function remap(c: Cells, test: (x: number, y: number) => boolean, map: Record<string, string>): void {
  for (let y = 0; y < c.length; y++) {
    for (let x = 0; x < c[0].length; x++) {
      const to = map[c[y][x]];
      if (to && test(x, y)) c[y][x] = to;
    }
  }
}
