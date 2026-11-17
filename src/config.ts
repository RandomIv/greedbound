// Fixed technical settings. Balance numbers live in src/data/*.json instead.

export const SCREEN = { width: 1280, height: 720 } as const;

/** The arena in world pixels; the camera shows it zoomed in. */
export const ARENA = { width: 640, height: 400 } as const;
export const ZOOM = 3;

/** Draw order. Actors (hero, enemies, props that stand up) use ACTOR + their y, so lower ones draw in front. */
export const DEPTH = {
  floor: 0,
  flat: 1, // shadows, puddles, the seal
  floorMark: 2, // spawn crosses, telegraphs, spike traps, lava
  coin: 5,
  actor: 10,
  enemyShot: 500,
  playerShot: 600,
  muzzle: 601,
  projectileArc: 650, // thrown rocks and acid flying over everything
  explosion: 690,
  effect: 700,
} as const;
