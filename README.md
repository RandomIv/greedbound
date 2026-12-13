# Greedbound

A top-down survivors-like for the course "Fundamentals of Computer Game Development" (KPI, 2026).
Heroes go down into the Pit for treasure: 15 waves over three layers (dirt, caves, volcano),
a guardian at the end of each layer, and a guide who is not what he seems.

Built with Phaser 3 and TypeScript, bundled with Vite. All sprites are pixel art written as code.

## How to play

Move with **W A S D** or the arrow keys; the hero shoots on his own. Survive each wave until the
timer runs out, pick up coins, and spend them in the guide's shop between waves. Before most waves
the guide offers two contracts: a harder wave for a better reward. Shrines on the floor give short
buffs, and the floor hazards (barrels, spikes, lava) hurt enemies as much as you. Every fifth wave
is a guardian fight; beat the third one to finish the run.

| Key              | Action              | Key       | Action                          |
|------------------|---------------------|-----------|---------------------------------|
| W A S D / arrows | Move                | 1 / 2 / 3 | Sign contract 1, 2 or decline   |
| Esc / P          | Pause               | R / L     | Reroll / lock an offer (shop)   |
| M                | Mute                | Enter     | Start, next wave                |

## Documents

- [Game design document](docs/GDD.md): the full design of the final game
- [Development plan](docs/development-plan.md): roles, phases, timeline
- [Balance notes](docs/balance.md): why the numbers are what they are
- [Changelog](CHANGELOG.md): how the game grew from the first prototype
- [Test report](docs/test-report.md): automated tests, manual scenarios, bugs and evidence
- [Presentation script](docs/presentation.md) (Ukrainian)

## Team

| Member | Role |
|--------|------|
| Sasha (Oleksandr Ivanyshyn) | Core developer: architecture, combat, enemies, guardians, hazards, sprites, story |
| Vlad (Vladyslav Tokovenko) | Systems and UI: stat modifiers, shop, contracts, shrines, screens, saving, sound, lighting |
| Yulia (Yulianna Vakhnina) | Game designer and project manager: GDD, plan, balance, presentation |
| Yaryk (Yaroslav Kantur) | QA: automated tests, manual scenarios, bug reports |

## Running

```bash
npm install
npm run dev        # builds the sprites, then starts the dev server
npm run build      # production build into dist/
npm run typecheck
```

`npm run sounds` rebuilds only the sounds: `sfx/*.ts` -> `public/assets/audio/*.wav` and
`src/generated/sounds.json`. Like the sprites, every sound is made in code by a tiny synth
(`sfx/lib.ts`): effects in `sfx/effects.ts`, background loops (one per layer and a calm one
for the shop and menus) in `sfx/ambient.ts`, boss music in `sfx/music.ts`. In the game, `sfx(scene, key)` and `playMusic(scene, key)`
from `src/core/audio.ts`; volumes and how often a sound may repeat are at the top of that file.

`npm run sprites` rebuilds only the sprite sheets: `art/*.ts` -> `public/assets/*.png`,
`src/generated/sheets.json`, and enlarged previews in `preview/` (not committed).

## Layout

```
art/              sprites as text grids, one file per character or set
sfx/              sound effects and loops as synth recipes
tools/            sprite and sound build scripts, small PNG and WAV encoders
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

## Shop, contracts, shrines, UI (Vlad)

Run flow: menu -> hero select -> intro -> wave 1 -> shop -> contract (from wave 2, not before
guardian waves) -> wave -> shop ... -> results. The shop and contract screens run on top of the
paused `GameScene` (`intermission()` / `startNextWave()`). The run is saved to localStorage at the
start of every shop, so the menu can continue it.

```
src/logic/modifiers.ts   stat modifiers: (base + adds) * muls; getStat() goes through them
src/logic/run.ts         the run: weapons, items, shop offers, contract rewards
src/logic/shop.ts        rarity chances, offer rolls, prices, reroll and sell
src/logic/contracts.ts   contract offers; `waveMods` is read by Waves, Enemies and hazards
src/logic/save.ts        run save, records, settings
src/systems/Arsenal.ts   up to 3 weapons, each a Weapons with its own cooldown
src/systems/Shrines.ts   magnet, aegis, piercing shrines and their buffs
src/systems/Chests.ts    elite chests, heal on kill
src/systems/Lighting.ts  the dark over the arena and the lights cut out of it
src/scenes/              Shop, Contract, Story, Results, Pause, Menu, Select, Hud
```

### Item data format (`src/data/items.json`)

```json
{ "key": "drill", "kind": "item", "name": "Drill Bits", "rarity": "rare", "price": 45,
  "desc": "+1 pierce on all weapons",
  "mods": [{ "stat": "pierce", "op": "add", "value": 1 }] }
```

- `kind`: `item` (passive, can be bought again and stacks) or `weapon` (then `weapon` is a key
  from weapons.json, and `mods` is not used).
- `rarity`: `common`, `uncommon`, `rare` or `legendary`. Chances per wave are in `shop.json`.
- `price`: base price on wave 1, the shop adds 10% per wave.
- `mods`: stat names from `src/types.ts`. `add` is added to the base, `mul` multiplies the result.
  Stats added for items: `luck` (better rarities), `greed` (chance a coin counts twice),
  `healOnKill` (chance to heal 1 HP), `damageTaken` (multiplier, used by Glass Cannon).

Contracts are in `contracts.json` (numbers in `values`), shrines and chests in `shrines.json`.

## Test keys

`N` skips the wave (or kills the guardian). It works only in the dev build (`npm run dev`).
