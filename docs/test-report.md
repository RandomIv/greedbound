# Greedbound: test report

Dec 10, 2026 · QA: Yaryk · build: `main` (dev build, `npm run dev`)

This report covers the automated tests (unit, system, data validation, property-based, browser smoke test) and the manual scenarios T01–T13 from the GDD testing plan. The automated part is done. The manual part is ready to fill in below.

## How to run

```bash
npm install
npx playwright install chromium   # once, for the browser test
npm test                          # Vitest: unit, system, data and property-based tests (~2 s)
npm run test:e2e                  # Playwright: starts the dev server and plays through the screens (~35 s)
npm run typecheck                 # the tests are type-checked together with the game
```

Environment of this run: Windows 11, Node 26.15, Vitest 5.1.2, fast-check 4.11.0, Playwright 1.65.2 (Chromium, 1280×720), Phaser 3.90.0.

## Results

| Suite | Folder | Tests | Passed | Failed | Status |
|---|---|---:|---:|---:|---|
| Unit tests (Vitest) | `tests/unit/` | 196 | 195 | 1 | ❌ 1 bug ([#2](https://github.com/RandomIv/greedbound/issues/2)) |
| System tests (Vitest, real systems on a fake scene) | `tests/systems/` | 23 | 21 | 2 | ❌ 1 bug ([#1](https://github.com/RandomIv/greedbound/issues/1)) |
| Data validation (Vitest) | `tests/data/` | 421 | 421 | 0 | ✅ |
| Property-based tests (fast-check) | `tests/props/` | 35 | 35 | 0 | ✅ |
| **Vitest total** (`npm test`) | | **675** | **672** | **3** | ❌ 3 failing tests = 2 bugs |
| Browser smoke test (Playwright) | `tests/e2e/` | 1 | 1 | 0 | ✅ |

The 3 failing tests fail **on purpose**: each one shows a real bug, and its GitHub issue explains it. They will pass once the bugs are fixed. Every other test passes.

### What each suite checks

**Unit tests**: one file per module in `src/logic/`:

| File | Module | What it checks |
|---|---|---|
| `scaling.test.ts` | `scaling` | HP, damage and enemy count on waves 1, 5 and 14 (4.25× HP, ~2.6× damage, 65 enemies on wave 14); wave length 20 s +3 s up to 60 s; elites from wave 6 at 5% +1% per wave; barrels, spike groups and lava pools per wave |
| `spawning.test.ts` | `spawning` | which enemy types are unlocked on each wave; spawns follow the type weights (30 000 seeded rolls) |
| `shop.test.ts` | `shop` | rarity chances on waves 1 and 14 and the straight line between them; luck; rarity rolls over 20 000 seeded rolls; prices +10% per wave; Iron Will discount; reroll 2 + 1 per wave + 1 per reroll, reset in the next shop; selling for 50%; buying fails without coins or a free slot (4th weapon refused); guaranteed Rare; locked offers carry over |
| `contracts.test.ts` | `contracts` | the two offers always differ and skip the last signed contract; each of the 10 contracts applies its penalty and reward and is removed after the wave; declining; Tax takes 20% and gives a stat item |
| `modifiers.test.ts`, `stats.test.ts`, `items.test.ts` | `modifiers`, `stats`, `items` | `(base + adds) × muls` in any order; sources and timed shrine buffs; the three heroes' stats match the GDD; max HP stays a whole number ≥ 1, other stats ≥ 0; every item does what its text says |
| `economy.test.ts` | `economy` | coin value with no contract, with greed, and under ×1.3, ×1.5, ×2 with the leftover part of a coin carried over. **1 failing test → [#2](https://github.com/RandomIv/greedbound/issues/2)** |
| `save.test.ts`, `run.test.ts` | `save`, `run` | saving and loading a run gives back the same run; a broken save is ignored; records (best wave, runs, kills, wins per hero); mute setting; nothing breaks when storage is blocked |
| `combat.test.ts`, `guardians.test.ts`, `guide.test.ts` | `combat`, `guardians`, `guide` | armor and the 1-damage minimum; hit areas; Sentinel, Warden and Pit Maw attack choice (phases at 66% and 33%); the guide's lines before and after guardians, never repeated in a run |

**System tests**: the real `src/systems/Waves.ts` and `Arsenal.ts` run in Node against a fake game scene and a fake clock, with Phaser mocked. They check the wave timer, the spawn rate, the 150-enemy cap, elites from wave 6, Horde, Overtime and Elite Hunt, guardian waves (no timer, at most 7 helpers), the `N` key, 3 weapon slots, and that the hero always keeps one weapon. **2 failing tests → [#1](https://github.com/RandomIv/greedbound/issues/1)**.

**Data validation**: every entry in all 11 JSON files in `src/data/` is checked (heroes, weapons, enemies, layers, items, contracts, shrines, hazards, run, shop, story):
- *Schema* (`schema.test.ts`): required fields, types, ranges, allowed values, no unknown or misspelled fields. A self-test proves the checker catches broken entries.
- *References* (`references.test.ts`): heroes → weapons; weapons ↔ shop offers (`w-<weapon>`, needed for selling); layers → guardians and hazards; every sprite sheet exists as a PNG of the right size; every animation exists and uses frames its sheet has; enemy hit boxes fit their frames; every sound is a WAV; every sound the code plays by name exists (the game skips unknown sounds silently).
- *GDD numbers* (`gdd-balance.test.ts`): the JSON matches the GDD tables for heroes, weapons, enemies, guardians, layers, contracts, shrines, chests, hazards, the shop and the items.

**Property-based tests**: fast-check checks rules that must always hold, over 300–1000 random inputs each:
- Offer prices and reroll costs are always whole numbers ≥ 1, for any wave and discount.
- Prices never go down with the wave, a discount never raises a price, and a sell price is never negative or above the buy price.
- Rarity chances are always between 0 and 1 and add up to 1, for any wave and luck; a roll never gives a rarity with 0% chance.
- Rolled offers always exist, have the right price, keep locked offers in place, and honour a guaranteed Rare.
- The two offered contracts always differ and never repeat the last signed one, also over whole random runs. Signing never takes more coins than the hero has. After any chain of contracts, no penalty is left over.
- No build of items, shrines and contracts can push a stat below its floor (max HP ≥ 1, the rest ≥ 0). Buying order never matters. Removing a buff restores the stats exactly.
- Scaling never goes down. Elite chance is a probability. Hazard counts stay in their ranges. Spawns are always unlocked types.
- Coins are never lost or made up (within float precision), and greed never lowers the payout.
- Any saved run loads back the same. Armor never increases damage.

**Browser smoke test** (`tests/e2e/smoke.spec.ts`): starts `npm run dev`, then plays main menu → hero select → intro → wave 1 → pause → quit to menu → sprite gallery. For every screen it checks that the scene is running, the canvas is on the page and not blank, every sprite sheet and sound loaded, and there are no console errors, uncaught errors or failed requests. Result: ✅ all screens load, no errors.

## Bugs found

| Issue | Title | Severity | Found by |
|---|---|---|---|
| [#1](https://github.com/RandomIv/greedbound/issues/1) | Enemies keep spawning in the last 2 s of every regular wave (GDD: the last 2 s are quiet) | medium | `tests/systems/waves.test.ts`: 2 tests |
| [#2](https://github.com/RandomIv/greedbound/issues/2) | Greed adds +1 coin instead of making the coin count twice under coin contracts | low | `tests/unit/economy.test.ts`: 1 test |

**#1**: `Waves.spawn()` never checks the time left, so every regular wave starts 2 spawns in its last 2 s and sends 2 more enemies than `15 × 1.12^(n−1)` (17 instead of 15 on wave 1, 67 instead of 65 on wave 14).

**#2**: `coinValue()` adds 1 for greed instead of doubling the coin, so under Bloodlust a greedy coin pays 3 instead of 4. The issue also notes a small float rounding loss in the coin carry.

### Observations, not filed

These are in scene code that the automated tests cannot reach, or they are documentation. Check them during the manual playtest (T03) and file them if the team agrees they are bugs:

1. **A locked offer keeps its old price.** `ShopScene.firstRoll()` carries a locked offer over with its price from the shop where it was rolled. That price has no growth for the later wave, and it keeps an Iron Will discount, even though the code says contract rewards "only last one shop". Check: lock an expensive offer, play two waves, and compare its price with the GDD formula.
2. **A locked 5th offer is lost after Silence.** Silence gives 5 offers for one shop. The next shop has 4 slots again, so an offer locked in slot 5 disappears.
3. **Stale docs about weapon slots.** `README.md` and the comment in `src/systems/Arsenal.ts` still say "up to 6 weapons". The code and the GDD say 3.
4. **Volatile wording.** In the game the penalty reads "Hazards appear twice as often". The GDD says "Twice as many hazards". The code doubles the number of barrels and spike groups, and both the number and the frequency of lava pools.

## Screenshots (`docs/evidence/`)

Taken by the Playwright smoke test on every run (1280×720, dev build):

| File | Screen |
|---|---|
| [`01-main-menu.png`](evidence/01-main-menu.png) | Main menu |
| [`02-hero-select.png`](evidence/02-hero-select.png) | Hero select (Mercenary highlighted) |
| [`03-intro-story.png`](evidence/03-intro-story.png) | Intro story, first page |
| [`04-gameplay-wave-1.png`](evidence/04-gameplay-wave-1.png) | Wave 1 in progress: HUD, timer, enemies, the hero shooting |
| [`05-pause-menu.png`](evidence/05-pause-menu.png) | Pause screen over the paused game |
| [`06-sprite-gallery.png`](evidence/06-sprite-gallery.png) | Sprite gallery |

## Manual test scenarios (T01–T13)

Played on the dev build (`npm run dev`), where **N** skips a wave or kills the guardian. Fill in one row per scenario. Save screenshots or recordings as `docs/evidence/T01-….png` / `.mp4`.

Date: ____________ · Browser and version: ____________ · Tester: Yaryk

| ID | Scenario | Expected result | Status | Evidence | Bug link |
|---|---|---|---|---|---|
| T01 | Start a run with each hero | Correct weapon and stats; intro plays; wave 1 begins | Pending manual playtest | | |
| T02 | Survive wave 1 without moving | The weapon fires on its own; coins drop; the shop opens after 20 s | Pending manual playtest | | |
| T03 | Buy, sell, reroll and lock in the shop | Coins and build update; the locked offer appears in the next shop; a 4th weapon is refused | Pending manual playtest | | |
| T04 | Sign each contract once | Penalty and reward work as described; the HUD shows the contract | Pending manual playtest | | |
| T05 | Decline both contracts | The wave runs with no modifiers | Pending manual playtest | | |
| T06 | Pick up each shrine type | Buff icon and timer appear; the effect is visible; it ends on time | Pending manual playtest | | |
| T07 | Shoot a barrel near enemies and near the hero | The blast hurts both; nearby barrels chain | Pending manual playtest | | |
| T08 | Lure enemies into spike traps and lava | Enemies take damage and can die there | Pending manual playtest | | |
| T09 | Reach waves 5 and 10 | Sentinel and Warden appear with their attacks; no contract before them; the hero falls to the next layer | Pending manual playtest | | |
| T10 | Defeat the Pit Maw on wave 15 | Phases change at 66% and 33% HP; the outro plays, then the results | Pending manual playtest | | |
| T11 | Lose all HP | Results show wave, kills and coins; records update | Pending manual playtest | | |
| T12 | Close the tab in the shop and reopen | Continue resumes the run from the same shop | Pending manual playtest | | |
| T13 | Play wave 14 with the Horde contract | Frame rate stays at or near 60 FPS in Chrome | Pending manual playtest | | |

### Notes for the playtest

- **T02:** watch the last 2 seconds of the wave. New red crosses there are bug [#1](https://github.com/RandomIv/greedbound/issues/1).
- **T03:** also check observations 1 and 2 above (locked offer price, lock after Silence).
- **T04:** Bloodlust, Darkness, Volatile and Horde with a greed item: a greedy coin should count twice (bug [#2](https://github.com/RandomIv/greedbound/issues/2)). The automated tests already confirm the numbers for all 10 contracts. In the game, check that they show up: the HUD, faster enemies, the dark, more hazards, and the next shop's discount, 5 offers or Rare.
- **T09, T10:** press N on a guardian wave to kill the guardian. Press N several times to reach waves 5, 10 and 15 quickly.
- **T13:** in Chrome, open DevTools → More tools → Rendering → Frame rendering stats to see the FPS.
