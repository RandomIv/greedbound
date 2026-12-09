// Every sprite sheet that tools/build-sprites.ts turns into a PNG.
import type { SheetDef } from './lib.ts';
import { HERO } from './hero.ts';
import { CRAWLER } from './crawler.ts';
import { BAT } from './bat.ts';
import { SPITTER } from './spitter.ts';
import { ACID, BULLET, COIN, FLASH, FLOOR, PUFF, SHADOW } from './props.ts';

export const SHEETS: SheetDef[] = [
  HERO,
  CRAWLER,
  BAT,
  SPITTER,
  FLOOR,
  COIN,
  BULLET,
  ACID,
  SHADOW,
  PUFF,
  FLASH,
];
