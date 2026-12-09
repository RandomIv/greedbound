import { ball, blank, dots, toGrid } from './lib.ts';
import type { Grid, SheetDef } from './lib.ts';
import { line, poly, put, rect, remap } from './kit.ts';

// The guide (shopkeeper and Broker): a tall, thin hooded figure, three-quarter view facing right.
// A closed ledger pressed to his chest, a lantern hanging from long bony fingers.
// No face, only eyes. He changes after each guardian falls: three stages, two idle frames each.
//   0-1 dirt: dim green eyes and lantern, calm
//   2-3 caves: brighter yellow eyes, a thin pale smile
//   4-5 volcano: red eyes, the smile wider, light leaking through the robe, the hem dissolving

const ROBE = 'ιςϑϖ';
const EYES = ['Ϙ', 'ϙ', 'Ϛ'];
const GLOW = ['Ϙ', 'ϙ', '^'];

function guide(stage: number, k: number): Grid {
  const c = blank(32, 32);
  const b = k; // slow breathing bob; the hem stays where it is

  // robe: narrow shoulders, falls straight, a little wider at the hem
  poly(c, [[13, 10 + b], [19, 10 + b], [21, 28], [10, 28]], 'ς');
  remap(c, (x) => x <= 12, { 'ς': 'ι' });
  remap(c, (x) => x >= 19, { 'ς': 'ϑ' });
  // long folds
  line(c, 14, 15 + b, 13, 27, 'ι');
  line(c, 17, 17 + b, 17, 27, 'ι');
  line(c, 19, 19, 20, 27, 'ϖ', false, 'ϑ');
  // ragged hem, no feet: he seems to stand a little above the floor
  for (let x = 10; x <= 21; x++) {
    put(c, x, 28, x <= 12 ? 'ι' : 'ς');
    if (x % 2 === 0) put(c, x, 29, 'ι');
    if (x % 4 === 1) put(c, x, 30, stage === 2 ? '1' : 'ι');
  }
  if (stage === 2) {
    // the hem frays into shadow and light leaks through cracks in the robe
    dots(c, [[9, 29, '1'], [22, 29, '1'], [11, 31, '1'], [19, 31, '1'], [15, 31, '1']]);
    dots(c, [[12, 22, '~'], [13, 23, '^'], [13, 24, '~'], [18, 21, '~'], [18, 22, '^'], [16, 26, '~']]);
  }

  // mantle over the shoulders
  ball(c, 16, 11.5 + b, 4.6, 2.4, ROBE, -0.1);

  // hood, peak leaning back
  ball(c, 16, 6.8 + b, 4, 4.8, ROBE, -0.02);
  dots(c, [[14, 2 + b, 'ς'], [13, 1 + b, 'ι'], [12, 1 + b, 'ι'], [15, 2 + b, 'ϑ']]);
  // deep opening facing right
  ball(c, 17.6, 7.6 + b, 2.6, 3.4, 'h', 0);
  line(c, 19, 5 + b, 19, 10 + b, '1');
  // eyes: two narrow points
  const eye = EYES[stage];
  put(c, 17, 7 + b, eye);
  put(c, 19, 7 + b, eye);
  if (stage === 2) {
    // eyes narrowed: a lid of shadow over each
    dots(c, [[17, 6 + b, '1'], [19, 6 + b, '1']]);
    put(c, 20, 7 + b, 'y');
  }
  // the smile appears later and widens
  if (stage === 1) put(c, 19, 10 + b, 'ζ');
  if (stage === 2) dots(c, [[17, 10 + b, 'ζ'], [18, 10 + b, 'η'], [19, 10 + b, 'θ'], [20, 9 + b, 'θ']]);

  // closed ledger held against the chest by the far arm
  rect(c, 12, 13 + b, 15, 18 + b, 'L');
  line(c, 12, 13 + b, 12, 18 + b, 'l');
  line(c, 16, 14 + b, 16, 18 + b, 'η');
  dots(c, [[13, 13 + b, 'k'], [14, 13 + b, 'k'], [15, 15 + b, '6'], [15, 16 + b, '$']]);
  // fingers over the cover
  dots(c, [[12, 15 + b, 'η'], [13, 15 + b, 'θ'], [12, 16 + b, 'η']]);

  // near arm: a sleeve hanging forward, bony fingers, a lantern on a short chain
  poly(c, [[18, 12 + b], [20, 12 + b], [22, 18 + b], [19, 18 + b]], 'ϑ');
  line(c, 19, 13 + b, 20, 18 + b, 'ς');
  dots(c, [[21, 19 + b, 'η'], [22, 19 + b, 'θ'], [22, 20 + b, 'η'], [20, 19 + b, 'ζ']]);
  line(c, 22, 21 + b, 22, 22 + b, 'm');
  // lantern: iron frame, the light inside matches the eyes
  const glow = GLOW[stage];
  rect(c, 21, 23 + b, 23, 26 + b, 'm');
  dots(c, [[22, 24 + b, glow], [22, 25 + b, stage === 2 ? '~' : glow], [21, 24 + b, 'n'], [23, 24 + b, 'n'], [22, 23 + b, 'n'], [22, 27 + b, 'm']]);
  return toGrid(c);
}

export const GUIDE: SheetDef = {
  name: 'guide',
  frameW: 32,
  frameH: 32,
  frames: [0, 1, 2].flatMap((s) => [guide(s, 0), guide(s, 1)]),
};
