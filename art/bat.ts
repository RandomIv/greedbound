import { ball, blank, dots, toGrid } from './lib.ts';
import type { Grid, SheetDef } from './lib.ts';

// Bat: front-facing, furry purple body, big ears, glowing yellow eyes, fangs.
// Wings are built from bones (shoulder, wrist, three finger tips) with scalloped
// membrane panels between the fingers. 4-frame flap: up, middle, down, middle.

type P = [number, number];

interface WingPose {
  shoulder: P;
  wrist: P;
  tips: [P, P, P];
  body: P; // where the membrane meets the body
}

const UP: WingPose = { shoulder: [12, 12], wrist: [6, 3], tips: [[1, 3], [2, 9], [6, 13]], body: [12, 16] };
const MID: WingPose = { shoulder: [12, 13], wrist: [5, 9], tips: [[1, 12], [2, 17], [7, 20]], body: [12, 18] };
const DOWN: WingPose = { shoulder: [12, 14], wrist: [6, 19], tips: [[2, 23], [6, 26], [10, 24]], body: [13, 20] };

function line(c: string[][], [x0, y0]: P, [x1, y1]: P, ch: string): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    if (y >= 0 && y < c.length && x >= 0 && x < c[0].length) c[y][x] = ch;
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

function tri(c: string[][], a: P, b: P, d: P, ch: string): void {
  const minX = Math.floor(Math.min(a[0], b[0], d[0]));
  const maxX = Math.ceil(Math.max(a[0], b[0], d[0]));
  const minY = Math.floor(Math.min(a[1], b[1], d[1]));
  const maxY = Math.ceil(Math.max(a[1], b[1], d[1]));
  const sign = (p: P, q: P, r: P) => (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1]);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const p: P = [x, y];
      const d1 = sign(p, a, b);
      const d2 = sign(p, b, d);
      const d3 = sign(p, d, a);
      const neg = d1 < 0 || d2 < 0 || d3 < 0;
      const pos = d1 > 0 || d2 > 0 || d3 > 0;
      if (neg && pos) continue;
      if (y >= 0 && y < c.length && x >= 0 && x < c[0].length) c[y][x] = ch;
    }
  }
}

function pull(a: P, b: P, toward: P, k: number): P {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  return [Math.round(mx + (toward[0] - mx) * k), Math.round(my + (toward[1] - my) * k)];
}

/** Draws the left wing into its own layer, so the right one can be mirrored. */
function wing(pose: WingPose): string[][] {
  const c = blank(32, 32);
  const { shoulder: s, wrist: w, tips, body: b } = pose;
  const edge = [...tips, b] as P[];
  const panelColors = ['Y', 'N', 'Y', 'N'];
  // membrane panels between fingers, with a scallop pulled toward the wrist
  for (let i = 0; i < edge.length - 1; i++) {
    const m = pull(edge[i], edge[i + 1], w, 0.3);
    tri(c, w, edge[i], m, panelColors[i]);
    tri(c, w, m, edge[i + 1], panelColors[i]);
  }
  tri(c, s, w, b, 'N');
  // leading edge panel between shoulder, wrist and first finger
  tri(c, s, w, tips[0], 'Y');

  // darker rim along the trailing edge
  const snapshot = c.map((r) => r.slice());
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      if (snapshot[y][x] === '.') continue;
      const below = y + 1 < 32 ? snapshot[y + 1][x] : '.';
      const left = x - 1 >= 0 ? snapshot[y][x - 1] : '.';
      if (below === '.' || left === '.') c[y][x] = 'M';
    }
  }
  // bones
  for (const t of tips) line(c, w, t, 'P');
  line(c, s, w, 'P');
  line(c, [s[0], s[1] - 1], [w[0] + 1, w[1] - 1], 'Q');
  // thumb claw at the wrist
  dots(c, [[w[0], w[1] - 1, 'w'], [w[0] - 1, w[1] - 1, 'U']]);
  return c;
}

function mirrorInto(dst: string[][], src: string[][]): void {
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const ch = src[y][x];
      if (ch !== '.') dst[y][31 - x] = ch;
    }
  }
}

function overlay(dst: string[][], src: string[][]): void {
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (src[y][x] !== '.') dst[y][x] = src[y][x];
}

function frame(pose: WingPose, bob: number): Grid {
  const c = blank(32, 32);
  const lw = wing(pose);
  overlay(c, lw);
  mirrorInto(c, lw);

  const FUR = 'vVPQU';
  // ears: lit left ear, shaded right ear
  dots(c, [
    [10, 4 + bob, 'P'],
    [10, 5 + bob, 'Q'], [11, 5 + bob, 'P'],
    [10, 6 + bob, 'Q'], [11, 6 + bob, 'Y'], [12, 6 + bob, 'P'],
    [10, 7 + bob, 'Q'], [11, 7 + bob, 'Z'], [12, 7 + bob, 'Y'], [13, 7 + bob, 'P'],
    [11, 8 + bob, 'Y'], [12, 8 + bob, 'Y'], [13, 8 + bob, 'P'],
    [21, 4 + bob, 'V'],
    [21, 5 + bob, 'P'], [20, 5 + bob, 'V'],
    [21, 6 + bob, 'P'], [20, 6 + bob, 'N'], [19, 6 + bob, 'V'],
    [21, 7 + bob, 'P'], [20, 7 + bob, 'Y'], [19, 7 + bob, 'N'], [18, 7 + bob, 'V'],
    [20, 8 + bob, 'N'], [19, 8 + bob, 'N'], [18, 8 + bob, 'V'],
  ]);
  ball(c, 15.5, 17 + bob, 4.4, 5, FUR);
  ball(c, 15.5, 11.5 + bob, 4.2, 3.6, FUR, 0.04);
  // fur tufts and chest
  dots(c, [
    [13, 15 + bob, 'U'], [14, 16 + bob, 'Q'], [12, 17 + bob, 'Q'],
    [15, 19 + bob, 'Q'], [16, 18 + bob, 'P'], [14, 20 + bob, 'P'],
    [13, 8 + bob, 'U'], [14, 8 + bob, 'Q'],
  ]);
  // eyes
  dots(c, [
    [13, 11 + bob, 'w'], [14, 11 + bob, 'z'], [14, 12 + bob, '6'],
    [17, 11 + bob, 'z'], [18, 11 + bob, 'z'], [17, 12 + bob, '6'],
  ]);
  // snout, mouth, fangs
  dots(c, [
    [15, 12 + bob, 'Q'], [16, 12 + bob, 'P'],
    [14, 13 + bob, 'x'], [15, 13 + bob, 'x'], [16, 13 + bob, 'x'], [17, 13 + bob, 'x'],
    [14, 14 + bob, 'w'], [17, 14 + bob, 'w'], [15, 14 + bob, 'X'], [16, 14 + bob, 'x'],
  ]);
  // feet
  dots(c, [
    [14, 22 + bob, 'P'], [14, 23 + bob, 'w'], [17, 22 + bob, 'V'], [17, 23 + bob, 'w'],
  ]);
  return toGrid(c);
}

export const BAT: SheetDef = {
  name: 'bat',
  frameW: 32,
  frameH: 32,
  frames: [frame(UP, 0), frame(MID, 0), frame(DOWN, -1), frame(MID, -1)],
};
