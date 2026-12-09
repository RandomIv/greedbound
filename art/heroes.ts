import { ball, blank, dots, toGrid } from './lib.ts';
import type { Grid, SheetDef } from './lib.ts';
import { line, poly, put, remap } from './kit.ts';

// The other two heroes, in the same frame layout as the Mercenary:
// idle 0-3, walk 4-7, facing right, feet on row 29.

interface Pose {
  bob: number; // body up/down
  legA: number; // back leg x offset
  legB: number; // front leg x offset
  liftA: number; // back foot lifted
  liftB: number; // front foot lifted
  tail: number; // scarf tail wave (sharpshooter)
}

const POSES: Pose[] = [
  // idle
  { bob: 0, legA: 0, legB: 0, liftA: 0, liftB: 0, tail: 0 },
  { bob: 0, legA: 0, legB: 0, liftA: 0, liftB: 0, tail: 1 },
  { bob: 1, legA: 0, legB: 0, liftA: 0, liftB: 0, tail: 0 },
  { bob: 1, legA: 0, legB: 0, liftA: 0, liftB: 0, tail: 2 },
  // walk: contact, passing, contact (legs swapped), passing
  { bob: 1, legA: -2, legB: 2, liftA: 0, liftB: 0, tail: 1 },
  { bob: 0, legA: 1, legB: -1, liftA: 1, liftB: 0, tail: 0 },
  { bob: 1, legA: 2, legB: -2, liftA: 0, liftB: 0, tail: 1 },
  { bob: 0, legA: -1, legB: 1, liftA: 0, liftB: 1, tail: 2 },
];

const STEEL = 'mnoO';
const TUNIC = 'ΓΔΛΣ';
const PANTS = '345';
const BOOT = 'lLk';

// Brawler: a stocky armored fighter with a bucket helmet, a red beard sticking out
// and a sawn-off double-barrel shotgun held at the hip.
function brawler(p: Pose): Grid {
  const c = blank(32, 32);
  const b = p.bob;

  // legs: short and sturdy, with armored boots
  ball(c, 12 + p.legA, 25.8, 2, 2.6, PANTS, -0.25);
  ball(c, 12 + p.legA, 28.4 - p.liftA, 2.4, 1.4, BOOT, -0.15);
  ball(c, 16.5 + p.legB, 25.8, 2.1, 2.6, PANTS, -0.05);
  ball(c, 17 + p.legB, 28.4 - p.liftB, 2.6, 1.4, BOOT, 0);
  line(c, 10 + p.legA, 29 - p.liftA, 14 + p.legA, 29 - p.liftA, '1');
  line(c, 15 + p.legB, 29 - p.liftB, 19 + p.legB, 29 - p.liftB, '1');

  // back shoulder plate
  ball(c, 10, 16.5 + b, 2.4, 2.3, STEEL, -0.42);

  // body in a blue tunic
  ball(c, 14.5, 19.5 + b, 5.4, 4.6, TUNIC, 0.02);
  // tunic skirt over the hips
  poly(c, [[10, 21 + b], [19, 21 + b], [20, 25 + b], [9, 25 + b]], 'Δ');
  remap(c, (x, y) => x <= 11 && y >= 21 + b && y <= 25 + b, { 'Δ': 'Γ' });
  remap(c, (x, y) => x >= 17 && y >= 22 + b && y <= 25 + b, { 'Δ': 'Λ' });
  line(c, 14, 23 + b, 14, 25 + b, 'Γ');
  // belt with a gold buckle
  line(c, 9, 21 + b, 20, 21 + b, 'l');
  dots(c, [[15, 21 + b, '6'], [16, 21 + b, '7']]);

  // breastplate
  ball(c, 15, 17.6 + b, 4, 3.2, STEEL, -0.3);
  line(c, 15, 15 + b, 15, 20 + b, 'm', false, 'no');
  dots(c, [[13, 16 + b, 'o'], [13, 15 + b, 'O']]);
  // dark neck gap under the helmet
  line(c, 11, 14 + b, 18, 14 + b, '1');

  // bucket helmet, flat on top
  ball(c, 15, 9.6 + b, 4.7, 4.8, STEEL, -0.2);
  for (let x = 0; x < 32; x++) for (let y = 0; y < 5 + b; y++) if ('mnoO'.includes(c[y][x])) c[y][x] = '.';
  line(c, 12, 5 + b, 17, 5 + b, 'o', false, 'mnoO');
  // flat brim
  line(c, 10, 13 + b, 20, 13 + b, 'm');
  line(c, 11, 12 + b, 19, 12 + b, 'n', false, 'mnoO');

  // red beard sticking out under the brim
  ball(c, 18.5, 15 + b, 2, 1.6, 'RST', -0.1);
  dots(c, [[19, 16 + b, 'r'], [18, 16 + b, 'R']]);
  // visor slit with a glint of an eye
  line(c, 16, 10 + b, 20, 10 + b, '1');
  line(c, 16, 11 + b, 19, 11 + b, 'm');
  put(c, 18, 10 + b, 'F');
  // ridge and rivets
  line(c, 14, 5 + b, 14, 12 + b, 'o', false, 'mn');
  dots(c, [[12, 10 + b, 'n'], [12, 12 + b, 'n'], [17, 12 + b, 'n']]);
  // a short red plume
  dots(c, [[13, 4 + b, 'R'], [14, 3 + b, 'S'], [15, 3 + b, 'T'], [12, 4 + b, 'r'], [14, 4 + b, 'R']]);

  // front shoulder plate
  ball(c, 17.5, 16.4 + b, 2.4, 2.1, STEEL, -0.12);
  dots(c, [[16, 15 + b, 'O'], [18, 18 + b, 'm']]);

  // sawn-off double barrel at the hip: wooden stock, steel receiver, two short barrels
  const gy = 20 + b;
  line(c, 12, gy + 1, 16, gy + 1, 'L');
  line(c, 13, gy + 2, 15, gy + 2, 'l');
  dots(c, [[14, gy + 1, 'k']]);
  line(c, 16, gy, 18, gy, 'n');
  line(c, 16, gy + 1, 18, gy + 1, 'm');
  line(c, 19, gy - 1, 27, gy - 1, 'n');
  line(c, 19, gy, 27, gy, 'm');
  line(c, 20, gy - 1, 25, gy - 1, 'o', false, 'n');
  dots(c, [[28, gy - 1, 'm'], [28, gy, 'm'], [27, gy - 1, '1'], [27, gy, '1']]);
  // wooden forend under the barrels
  line(c, 20, gy + 1, 23, gy + 1, 'k');
  line(c, 21, gy + 2, 23, gy + 2, 'L');
  // gauntlets: back hand on the grip, front hand on the forend
  ball(c, 16.5, gy + 2, 1.4, 1.3, 'mno', 0);
  ball(c, 22, gy + 2, 1.5, 1.3, 'mno', 0.1);
  return toGrid(c);
}

const COAT = 'ΞΠΦΩω';
const SCARF = 'χφυ';
const SKIN = 'stu';

// Sharpshooter: thin figure in a long olive coat with a wide-brim hat,
// a mustard scarf over the mouth and a long scoped rifle at the shoulder.
function sharpshooter(p: Pose): Grid {
  const c = blank(32, 32);
  const b = p.bob;

  // thin legs and boots
  line(c, 12 + p.legA, 23, 12 + p.legA, 27 - p.liftA, '3');
  line(c, 13 + p.legA, 23, 13 + p.legA, 27 - p.liftA, '3');
  dots(c, [[11 + p.legA, 28 - p.liftA, 'l'], [12 + p.legA, 28 - p.liftA, 'l'], [13 + p.legA, 28 - p.liftA, 'L'], [14 + p.legA, 28 - p.liftA, 'l']]);
  line(c, 11 + p.legA, 29 - p.liftA, 14 + p.legA, 29 - p.liftA, '1');
  line(c, 16 + p.legB, 23, 16 + p.legB, 27 - p.liftB, '4');
  line(c, 17 + p.legB, 23, 17 + p.legB, 27 - p.liftB, '5');
  dots(c, [[15 + p.legB, 28 - p.liftB, 'L'], [16 + p.legB, 28 - p.liftB, 'L'], [17 + p.legB, 28 - p.liftB, 'k'], [18 + p.legB, 28 - p.liftB, 'L']]);
  line(c, 15 + p.legB, 29 - p.liftB, 18 + p.legB, 29 - p.liftB, '1');

  // long coat: tails flare back while walking
  const flare = p.legA < 0 || p.legB < 0 ? 1 : 0;
  poly(c, [[11, 15 + b], [19, 15 + b], [20.5, 26], [9 - flare, 26]], 'Φ');
  remap(c, (x, y) => x <= 12 && y >= 15 && y <= 26, { 'Φ': 'Π' });
  remap(c, (x, y) => x >= 18 && y >= 15 && y <= 26, { 'Φ': 'Ω' });
  // coat opening and hem
  line(c, 17, 19 + b, 18, 25, 'Ξ');
  line(c, 9 - flare, 26, 20, 26, 'Ξ', false, 'ΠΦΩ.');
  line(c, 9 - flare, 25, 11, 25, 'Ξ', false, 'Π');

  // torso and shoulders
  ball(c, 15, 15.5 + b, 4.3, 4.4, COAT, 0.02);
  // belt with a pouch
  line(c, 11, 19 + b, 19, 19 + b, 'l');
  dots(c, [[13, 19 + b, '6'], [11, 20 + b, 'L'], [12, 20 + b, 'L'], [11, 21 + b, 'l'], [12, 21 + b, 'l']]);

  // head
  ball(c, 16.2, 8.2 + b, 3.2, 3.4, SKIN, 0.1);
  dots(c, [[18, 8 + b, '1'], [18, 7 + b, 'a'], [17, 7 + b, 'a'], [19, 9 + b, 't'], [14, 8 + b, 's']]);
  // hair at the back
  dots(c, [[13, 7 + b, 'a'], [13, 8 + b, 'a'], [13, 9 + b, 'b'], [14, 9 + b, 'a']]);

  // wide-brim hat
  ball(c, 15.5, 3.6 + b, 3.4, 2.8, COAT, -0.25);
  for (let x = 0; x < 32; x++) if (b + 1 >= 0 && 'ΞΠΦΩω'.includes(c[1 + b][x])) c[1 + b][x] = '.';
  line(c, 13, 1 + b, 17, 1 + b, 'Φ');
  line(c, 10, 6 + b, 21, 6 + b, 'Π');
  line(c, 11, 5 + b, 20, 5 + b, 'Φ', false, 'ΞΠΦΩω');
  line(c, 12, 5 + b, 19, 5 + b, 'χ', false, 'ΞΠΦΩω');
  dots(c, [[10, 6 + b, 'Ξ'], [21, 6 + b, 'Ω'], [22, 6 + b, 'Π'], [14, 2 + b, 'ω']]);

  // scarf over the mouth, tail blowing back
  ball(c, 16, 11.3 + b, 3.6, 1.8, SCARF, 0.05);
  dots(c, [[18, 10 + b, 'φ'], [19, 10 + b, 'υ']]);
  const t = p.tail;
  const tail: Array<[number, number]> = [
    [12, 11], [11, 11], [10, 11], [9, 12], [8, 12 - (t === 1 ? 1 : 0)], [7, 12 + (t === 2 ? 1 : 0)],
  ];
  tail.forEach(([x, y], i) => {
    put(c, x, y + b, i % 2 ? 'χ' : 'φ');
    put(c, x, y + b + 1, 'χ');
  });
  put(c, 6, 12 + b + (t === 2 ? 1 : 0) - (t === 1 ? 1 : 0), 'υ');

  // long rifle at the shoulder: stock, body, barrel, scope
  const ry = 14 + b;
  line(c, 10, ry + 1, 14, ry + 1, 'L');
  line(c, 9, ry + 2, 13, ry + 2, 'l');
  line(c, 12, ry, 15, ry, 'k');
  line(c, 15, ry, 21, ry, 'L');
  line(c, 15, ry + 1, 21, ry + 1, 'l');
  line(c, 22, ry, 31, ry, 'n');
  line(c, 23, ry, 29, ry, 'o', false, 'n');
  dots(c, [[22, ry + 1, 'm'], [26, ry + 1, 'm']]);
  // scope
  line(c, 16, ry - 2, 21, ry - 2, 'm');
  line(c, 17, ry - 2, 20, ry - 2, 'n');
  dots(c, [[21, ry - 2, 'p'], [17, ry - 1, 'm'], [20, ry - 1, 'm']]);
  // hands
  dots(c, [[14, ry + 1, 't'], [15, ry + 1, 's'], [21, ry + 1, 't'], [22, ry + 2, 's'], [21, ry + 2, 't']]);
  return toGrid(c);
}

export const BRAWLER: SheetDef = { name: 'brawler', frameW: 32, frameH: 32, frames: POSES.map(brawler) };
export const SHARPSHOOTER: SheetDef = { name: 'sharpshooter', frameW: 32, frameH: 32, frames: POSES.map(sharpshooter) };
