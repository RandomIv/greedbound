import type Phaser from 'phaser';

// Every animation in the game, created once in BootScene.

interface AnimDef {
  key: string;
  sheet: string;
  start: number;
  end: number;
  frameRate: number;
  repeat: number;
  /** Explicit frame order (overrides start and end). */
  frames?: number[];
}

export const ANIMS: AnimDef[] = [
  // heroes
  { key: 'hero-idle', sheet: 'hero', start: 0, end: 3, frameRate: 5, repeat: -1 },
  { key: 'hero-walk', sheet: 'hero', start: 4, end: 7, frameRate: 10, repeat: -1 },
  { key: 'brawler-idle', sheet: 'brawler', start: 0, end: 3, frameRate: 5, repeat: -1 },
  { key: 'brawler-walk', sheet: 'brawler', start: 4, end: 7, frameRate: 9, repeat: -1 },
  { key: 'sharpshooter-idle', sheet: 'sharpshooter', start: 0, end: 3, frameRate: 5, repeat: -1 },
  { key: 'sharpshooter-walk', sheet: 'sharpshooter', start: 4, end: 7, frameRate: 10, repeat: -1 },
  // enemies
  { key: 'crawler-crawl', sheet: 'crawler', start: 0, end: 3, frameRate: 8, repeat: -1 },
  { key: 'bat-fly', sheet: 'bat', start: 0, end: 3, frameRate: 12, repeat: -1 },
  { key: 'spitter-idle', sheet: 'spitter', start: 0, end: 3, frameRate: 6, repeat: -1 },
  { key: 'spitter-spit', sheet: 'spitter', start: 4, end: 5, frameRate: 4, repeat: 0 },
  { key: 'brute-walk', sheet: 'brute', start: 0, end: 3, frameRate: 6, repeat: -1 },
  { key: 'brute-wind', sheet: 'brute', start: 4, end: 4, frameRate: 1, repeat: 0 },
  { key: 'brute-charge', sheet: 'brute', start: 5, end: 5, frameRate: 1, repeat: 0 },
  { key: 'splitter-crawl', sheet: 'splitter', start: 0, end: 3, frameRate: 7, repeat: -1 },
  { key: 'splitter-split', sheet: 'splitter', start: 4, end: 4, frameRate: 1, repeat: 0 },
  // guardians
  { key: 'sentinel-idle', sheet: 'boss-sentinel', start: 0, end: 1, frameRate: 2, repeat: -1 },
  { key: 'sentinel-slam', sheet: 'boss-sentinel', start: 2, end: 3, frameRate: 3, repeat: 0 },
  { key: 'warden-idle', sheet: 'boss-warden', start: 0, end: 1, frameRate: 2, repeat: -1 },
  { key: 'warden-bash', sheet: 'boss-warden', start: 2, end: 3, frameRate: 4, repeat: 0 },
  { key: 'maw-rise', sheet: 'boss-maw', start: 0, end: 2, frameRate: 3, repeat: 0 },
  { key: 'maw-idle', sheet: 'boss-maw', start: 2, end: 2, frameRate: 1, repeat: 0 },
  { key: 'maw-roar', sheet: 'boss-maw', start: 0, end: 0, frameRate: 3, repeat: 0, frames: [3, 3, 2] },
  // the guide, one loop per stage of the story
  { key: 'guide-0', sheet: 'guide', start: 0, end: 1, frameRate: 2, repeat: -1 },
  { key: 'guide-1', sheet: 'guide', start: 2, end: 3, frameRate: 2, repeat: -1 },
  { key: 'guide-2', sheet: 'guide', start: 4, end: 5, frameRate: 2, repeat: -1 },
  // loot, shots and effects
  { key: 'coin-spin', sheet: 'coin', start: 0, end: 3, frameRate: 8, repeat: -1 },
  { key: 'bullet', sheet: 'bullet', start: 0, end: 1, frameRate: 14, repeat: -1 },
  { key: 'pellet', sheet: 'pellet', start: 0, end: 1, frameRate: 14, repeat: -1 },
  { key: 'round', sheet: 'round', start: 0, end: 1, frameRate: 14, repeat: -1 },
  { key: 'acid', sheet: 'acid', start: 0, end: 1, frameRate: 8, repeat: -1 },
  { key: 'rune', sheet: 'rune', start: 0, end: 1, frameRate: 10, repeat: -1 },
  { key: 'puff', sheet: 'puff', start: 0, end: 4, frameRate: 18, repeat: 0 },
  { key: 'flash', sheet: 'flash', start: 0, end: 1, frameRate: 24, repeat: 0 },
  // shrines (frame = type * 2 + k), the elite chest
  { key: 'shrine-magnet', sheet: 'shrines', start: 0, end: 1, frameRate: 3, repeat: -1 },
  { key: 'shrine-aegis', sheet: 'shrines', start: 2, end: 3, frameRate: 3, repeat: -1 },
  { key: 'shrine-piercing', sheet: 'shrines', start: 4, end: 5, frameRate: 3, repeat: -1 },
  { key: 'chest-shake', sheet: 'chest', start: 0, end: 0, frameRate: 12, repeat: 3, frames: [0, 1] },
  { key: 'chest-open', sheet: 'chest', start: 2, end: 3, frameRate: 8, repeat: 0 },
  // hazards
  { key: 'barrel-fuse', sheet: 'barrel', start: 1, end: 2, frameRate: 10, repeat: -1 },
  { key: 'explosion', sheet: 'explosion', start: 0, end: 5, frameRate: 16, repeat: 0 },
  { key: 'spikes-up', sheet: 'spikes', start: 0, end: 3, frameRate: 12, repeat: 0 },
  { key: 'spikes-down', sheet: 'spikes', start: 0, end: 0, frameRate: 12, repeat: 0, frames: [3, 2, 0] },
  { key: 'lava', sheet: 'lava', start: 0, end: 3, frameRate: 6, repeat: -1 },
];

export function createAnims(scene: Phaser.Scene): void {
  for (const a of ANIMS) {
    if (scene.anims.exists(a.key)) continue;
    scene.anims.create({
      key: a.key,
      frames: a.frames
        ? scene.anims.generateFrameNumbers(a.sheet, { frames: a.frames })
        : scene.anims.generateFrameNumbers(a.sheet, { start: a.start, end: a.end }),
      frameRate: a.frameRate,
      repeat: a.repeat,
    });
  }
}
