// Every sprite sheet that tools/build-sprites.ts turns into a PNG.
import type { SheetDef } from './lib.ts';
import { HERO } from './hero.ts';
import { CRAWLER } from './crawler.ts';
import { BAT } from './bat.ts';
import { SPITTER } from './spitter.ts';
import { ACID, BULLET, COIN, FLASH, FLOOR, PELLET, PUFF, ROUND, RUNE, SHADOW } from './props.ts';
import { CARVINGS_SHEET, DECO_CAVE_SHEET, DECO_DIRT_SHEET, DECO_VOLCANO_SHEET, FLOOR_CAVE, FLOOR_DIRT, SEAL } from './areas.ts';
import { BARREL, EXPLOSION, LAVA, SPIKES } from './hazards.ts';
import { BRUTE } from './brute.ts';
import { SPLITTER } from './splitter.ts';
import { PIT_MAW, SENTINEL, WARDEN } from './bosses.ts';
import { BRAWLER, SHARPSHOOTER } from './heroes.ts';
import { GUIDE } from './guide.ts';
import { BUFF_ICONS, CHEST, SHRINES } from './shrines.ts';

export const SHEETS: SheetDef[] = [
  HERO,
  BRAWLER,
  SHARPSHOOTER,
  CRAWLER,
  BAT,
  SPITTER,
  BRUTE,
  SPLITTER,
  SENTINEL,
  WARDEN,
  PIT_MAW,
  GUIDE,
  FLOOR,
  FLOOR_DIRT,
  FLOOR_CAVE,
  DECO_DIRT_SHEET,
  DECO_CAVE_SHEET,
  DECO_VOLCANO_SHEET,
  CARVINGS_SHEET,
  SEAL,
  BARREL,
  EXPLOSION,
  SPIKES,
  LAVA,
  COIN,
  BULLET,
  PELLET,
  ROUND,
  ACID,
  RUNE,
  SHADOW,
  PUFF,
  FLASH,
  SHRINES,
  BUFF_ICONS,
  CHEST,
];
