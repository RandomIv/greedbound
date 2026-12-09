// Turns the text sprites in art/ into PNG spritesheets for the game,
// plus enlarged previews for checking the art.
//   public/assets/<name>.png   one horizontal strip per sheet, 1 px per pixel
//   src/generated/sheets.json  frame sizes and counts, read by the game
//   preview/<name>.png         frames enlarged on a dark background
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { encodePng } from './png.ts';
import { PALETTE } from '../art/palette.ts';
import { outline } from '../art/lib.ts';
import type { Grid, SheetDef } from '../art/lib.ts';
import { SHEETS } from '../art/index.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const assetsDir = join(root, 'public', 'assets');
const previewDir = join(root, 'preview');
const generatedDir = join(root, 'src', 'generated');
for (const dir of [assetsDir, previewDir, generatedDir]) mkdirSync(dir, { recursive: true });

type RGBA = [number, number, number, number];

function parseColor(hex: string): RGBA {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) : 255;
  return [r, g, b, a];
}

const COLORS: Record<string, RGBA> = {};
for (const [key, hex] of Object.entries(PALETTE)) COLORS[key] = parseColor(hex);

function colorOf(ch: string, sheet: string, frame: number): RGBA | null {
  if (ch === '.') return null;
  const c = COLORS[ch];
  if (!c) throw new Error(`${sheet} frame ${frame}: unknown palette key "${ch}"`);
  return c;
}

function blend(dst: Uint8Array, i: number, c: RGBA): void {
  const a = c[3] / 255;
  const da = dst[i + 3] / 255;
  const outA = a + da * (1 - a);
  if (outA === 0) return;
  for (let k = 0; k < 3; k++) {
    dst[i + k] = Math.round((c[k] * a + dst[i + k] * da * (1 - a)) / outA);
  }
  dst[i + 3] = Math.round(outA * 255);
}

function finalFrames(def: SheetDef): Grid[] {
  return def.frames.map((f, i) => {
    if (f.length !== def.frameH || f.some((row) => row.length !== def.frameW)) {
      throw new Error(`${def.name} frame ${i}: wrong size`);
    }
    return def.outline === false || def.flat?.includes(i) ? f : outline(f);
  });
}

function writeStrip(def: SheetDef, frames: Grid[]): void {
  const w = def.frameW * frames.length;
  const h = def.frameH;
  const px = new Uint8Array(w * h * 4);
  frames.forEach((f, fi) => {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < def.frameW; x++) {
        const c = colorOf(f[y][x], def.name, fi);
        if (!c) continue;
        blend(px, (y * w + fi * def.frameW + x) * 4, c);
      }
    }
  });
  writeFileSync(join(assetsDir, `${def.name}.png`), encodePng(w, h, px));
}

function writePreview(def: SheetDef, frames: Grid[]): void {
  const scale = def.frameW <= 16 ? 12 : def.frameW <= 32 ? 8 : 6;
  const perRow = Math.min(frames.length, Math.max(1, Math.floor(1600 / (def.frameW * scale + 8))));
  const rows = Math.ceil(frames.length / perRow);
  const cellW = def.frameW * scale;
  const cellH = def.frameH * scale;
  const gap = 8;
  const w = perRow * cellW + (perRow + 1) * gap;
  const h = rows * cellH + (rows + 1) * gap;
  const px = new Uint8Array(w * h * 4);
  const bg: RGBA = [12, 8, 16, 255];
  const tileA: RGBA = [36, 28, 44, 255];
  const tileB: RGBA = [42, 33, 51, 255];
  for (let i = 0; i < w * h; i++) px.set(bg, i * 4);

  frames.forEach((f, fi) => {
    const ox = gap + (fi % perRow) * (cellW + gap);
    const oy = gap + Math.floor(fi / perRow) * (cellH + gap);
    for (let y = 0; y < def.frameH; y++) {
      for (let x = 0; x < def.frameW; x++) {
        const checker = (Math.floor(x / 4) + Math.floor(y / 4)) % 2 === 0 ? tileA : tileB;
        const c = colorOf(f[y][x], def.name, fi);
        for (let sy = 0; sy < scale; sy++) {
          for (let sx = 0; sx < scale; sx++) {
            const i = ((oy + y * scale + sy) * w + ox + x * scale + sx) * 4;
            px.set(checker, i);
            if (c) blend(px, i, c);
          }
        }
      }
    }
  });
  writeFileSync(join(previewDir, `${def.name}.png`), encodePng(w, h, px));
}

const manifest: Record<string, { frameW: number; frameH: number; frames: number }> = {};
for (const def of SHEETS) {
  const frames = finalFrames(def);
  writeStrip(def, frames);
  writePreview(def, frames);
  manifest[def.name] = { frameW: def.frameW, frameH: def.frameH, frames: frames.length };
  console.log(`${def.name}: ${frames.length} frames ${def.frameW}x${def.frameH}`);
}
writeFileSync(join(generatedDir, 'sheets.json'), JSON.stringify(manifest, null, 2) + '\n');
