# Greedbound

A top-down survivors-like for the course "Fundamentals of Computer Game Development" (KPI, 2026).
Heroes go down into the Pit for treasure: 15 waves over three layers (dirt, caves, volcano),
a guardian at the end of each layer, and a guide who is not what he seems.

Built with Phaser 3 and TypeScript, bundled with Vite. All sprites are pixel art written as code.

## Running

```bash
npm install
npm run dev        # builds the sprites, then starts the dev server
npm run build      # production build into dist/
npm run typecheck
```

`npm run sprites` rebuilds only the sprite sheets: `art/*.ts` -> `public/assets/*.png`,
`src/generated/sheets.json`, and enlarged previews in `preview/` (not committed).

## Layout

```
art/              sprites as text grids, one file per character or set
tools/            sprite build script and a small PNG encoder
src/
  main.ts         Phaser config and scene list
  config.ts       screen, arena, camera zoom, draw order
  types.ts        names and data shapes shared by everything
  core/           event bus, HUD state, text and floor helpers, animations
  data/           balance data as JSON (heroes, weapons, enemies, layers, hazards, run, story)
  logic/          pure functions, no Phaser: scaling formulas, stats, combat, spawning, guardian AI choices
  systems/        game systems: Player, Weapons, Projectiles, Enemies, Coins, Arena, Waves,
                  Hazards (barrels, spike traps, lava) and Guardians (Sentinel, Warden, Pit Maw)
  scenes/         Boot, Menu, Gallery, World, Select, Game, Hud
```

`GameScene` only creates the systems, connects their collisions and updates them each frame.
Systems announce what happened on the event bus (`src/core/events.ts`), so other features
(shop, items, contracts, chests) can listen without touching the combat code:

```ts
const off = bus.on('eliteKilled', (x, y) => dropChest(x, y));
```

## Test keys

While there is no shop yet: `N` skips the wave (or kills the guardian), `U` gives a fake upgrade.
