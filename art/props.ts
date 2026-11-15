import { blank, flipX, grid, toGrid } from './lib.ts';
import type { Grid, SheetDef } from './lib.ts';

// Floor tiles, 16x16: plain slab, split slab, cracked slab, glowing crack.
const SLAB = grid(`
+=============-:
=-------------;:
=--;----------;:
=------=------;:
=-------------;:
=----------;--;:
=-------------;:
=--=----------;:
=-------------;:
=-----;-------;:
=-------------;:
=---------=---;:
=-------------;:
=--;----------;:
-;;;;;;;;;;;;;;:
::::::::::::::::
`, 16, 16, 'slab');

const SPLIT = grid(`
+======-+======:
=------;=-----;:
=--;---;=-----;:
=------;=--=--;:
=----=-;=-----;:
=------;=-----;:
-;;;;;;:-;;;;;;:
::::::::::::::::
+===========-:+=
=-----------;:=-
=--=--------;:=-
=-----------;:=-
=-------;---;:=-
=-----------;:=;
-;;;;;;;;;;;;:-;
::::::::::::::::
`, 16, 16, 'split');

const CRACKED = grid(`
+=============-:
=-------------;:
=--;------:---;:
=--------:----;:
=--------:----;:
=-------:-----;:
=------::-----;:
=-----:--:----;:
=----:----:---;:
=---:-----;:--;:
=---:-------:-;:
=--:----------;:
=--:----------;:
=--;----------;:
-;;;;;;;;;;;;;;:
::::::::::::::::
`, 16, 16, 'cracked');

const EMBER = grid(`
+=============-:
=-------------;:
=--;----:-----;:
=-------~:----;:
=------:^~----;:
=------~^:----;:
=-----:~------;:
=-----~^:-----;:
=----:^~------;:
=----~:-------;:
=---:~--------;:
=---~:-----=--;:
=--:----------;:
=--;----------;:
-;;;;;;;;;;;;;;:
::::::::::::::::
`, 16, 16, 'ember');

export const FLOOR: SheetDef = { name: 'floor-volcano', frameW: 16, frameH: 16, outline: false, frames: [SLAB, SPLIT, CRACKED, EMBER] };

// Coin spinning, 8x8.
const COIN_FRONT = grid(`
..6666..
.67@77$.
67@7777$
677$$76$
677$$76$
6777776$
.67776$.
..$$$$..
`, 8, 8, 'coin');
const COIN_TURN = grid(`
...66...
..6@76..
..6776$.
..67$6$.
..67$6$.
..6776$.
..6776$.
...$$...
`, 8, 8, 'coin turn');
const COIN_EDGE = grid(`
...66...
...7$...
...7$...
...@$...
...7$...
...7$...
...7$...
...$$...
`, 8, 8, 'coin edge');
export const COIN: SheetDef = { name: 'coin', frameW: 8, frameH: 8, frames: [COIN_FRONT, COIN_TURN, COIN_EDGE, flipX(COIN_TURN)] };

// Hero bullet, a hot orb, 8x8, 2 frames.
export const BULLET: SheetDef = {
  name: 'bullet',
  frameW: 8,
  frameH: 8,
  outline: false,
  frames: [
    grid(`
........
...~~...
..~^^~..
.~^@@^~.
.~^@@^~.
..~^^~..
...~~...
........
`, 8, 8, 'bullet 0'),
    grid(`
........
........
...~~...
..~^@~..
..~@^~..
...~~...
........
........
`, 8, 8, 'bullet 1'),
  ],
};

// Shotgun pellet, 8x8, 2 frames: small and hot.
export const PELLET: SheetDef = {
  name: 'pellet',
  frameW: 8,
  frameH: 8,
  outline: false,
  frames: [
    grid(`
........
........
...~~...
..~@^~..
..~^^~..
...~~...
........
........
`, 8, 8, 'pellet 0'),
    grid(`
........
........
........
...~^...
...^~...
........
........
........
`, 8, 8, 'pellet 1'),
  ],
};

// Rifle round, 8x8, 2 frames: a long white-hot tracer (the game rotates it to its direction).
export const ROUND: SheetDef = {
  name: 'round',
  frameW: 8,
  frameH: 8,
  outline: false,
  frames: [
    grid(`
........
........
........
~^^@@ww.
~^^@@ww.
........
........
........
`, 8, 8, 'round 0'),
    grid(`
........
........
........
.~^@www.
.~^@www.
........
........
........
`, 8, 8, 'round 1'),
  ],
};

// Guardian rune bolt (Warden's ring), 8x8, 2 frames, in the seal's teal.
export const RUNE: SheetDef = {
  name: 'rune',
  frameW: 8,
  frameH: 8,
  outline: false,
  frames: [
    grid(`
...((...
..()).(.
.()!!)..
()!ww!)(
.()!!)..
..()).(.
...((...
........
`, 8, 8, 'rune 0'),
    grid(`
........
..(()...
.()!)(..
.(!w!)(.
..(!)(..
...((...
........
........
`, 8, 8, 'rune 1'),
  ],
};

// Spitter acid glob, 8x8, 2 frames.
export const ACID: SheetDef = {
  name: 'acid',
  frameW: 8,
  frameH: 8,
  outline: false,
  frames: [
    grid(`
...GG...
..GHHG..
.GHIIHG.
.GHIwHG.
.GHHIHG.
..GHHG..
...GG...
........
`, 8, 8, 'acid 0'),
    grid(`
........
..GGGG..
.GHIIHG.
GHIwIHHG
.GHHHHG.
..GGGG..
........
........
`, 8, 8, 'acid 1'),
  ],
};

// Soft ground shadow, 24x8.
function shadow(): Grid {
  const c = blank(24, 8);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 24; x++) {
      const nx = (x + 0.5 - 12) / 11;
      const ny = (y + 0.5 - 4) / 3.5;
      if (nx * nx + ny * ny <= 1) c[y][x] = '#';
    }
  }
  return toGrid(c);
}
export const SHADOW: SheetDef = { name: 'shadow', frameW: 24, frameH: 8, outline: false, frames: [shadow()] };

// Death burst, 16x16, 5 frames: flash, fire ring, sparks, smoke, fading smoke.
function puff(k: number): Grid {
  const c = blank(16, 16);
  let seed = 7 + k * 13;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const d = Math.hypot(x + 0.5 - 8, y + 0.5 - 8);
      if (k === 0 && d < 3.2) c[y][x] = d < 1.8 ? 'w' : '@';
      if (k === 1) {
        if (d < 2.2) c[y][x] = '@';
        else if (d < 4.2) c[y][x] = '^';
        else if (d < 5) c[y][x] = '~';
      }
      if (k === 2) {
        if (d > 3.5 && d < 6 && rnd() < 0.55) c[y][x] = d < 4.8 ? '^' : '~';
        else if (d < 3 && rnd() < 0.35) c[y][x] = '+';
      }
      if (k === 3 && d > 3 && d < 7 && rnd() < 0.35) c[y][x] = rnd() < 0.5 ? '+' : '*';
      if (k === 4 && d > 4 && d < 7.6 && rnd() < 0.18) c[y][x] = '=';
    }
  }
  return toGrid(c);
}
export const PUFF: SheetDef = { name: 'puff', frameW: 16, frameH: 16, outline: false, frames: [0, 1, 2, 3, 4].map(puff) };

// Muzzle flash, 8x8, 2 frames.
export const FLASH: SheetDef = {
  name: 'flash',
  frameW: 8,
  frameH: 8,
  outline: false,
  frames: [
    grid(`
........
..^.....
...^.^..
.^^@@^^~
...@w@^.
..^.^...
........
........
`, 8, 8, 'flash 0'),
    grid(`
........
........
....^...
..^@@^~.
...^@...
........
........
........
`, 8, 8, 'flash 1'),
  ],
};
