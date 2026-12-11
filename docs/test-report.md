# Greedbound: test report

Dec 10–11, 2026 · QA: Yaryk · build: `main` (dev build, `npm run dev`)

This report covers the automated tests (unit, system, data validation, property-based, browser smoke test) and the manual scenarios T01–T13 from the GDD testing plan. The scenarios were played on Dec 11 in Google Chrome, driven by a Playwright script with real keys and clicks; see [How the scenarios were played](#how-the-scenarios-were-played). Both parts are done.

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
| Manual scenarios T01–T13 (played in Chrome) | [table below](#manual-test-scenarios-t01t13) | 13 | 12 | 1 | ❌ T03 fails on [#3](https://github.com/RandomIv/greedbound/issues/3) and [#4](https://github.com/RandomIv/greedbound/issues/4) |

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
| [#1](https://github.com/RandomIv/greedbound/issues/1) | Enemies keep spawning in the last 2 s of every regular wave (GDD: the last 2 s are quiet) | medium | `tests/systems/waves.test.ts`: 2 tests; seen again in T02 |
| [#2](https://github.com/RandomIv/greedbound/issues/2) | Greed adds +1 coin instead of making the coin count twice under coin contracts | low | `tests/unit/economy.test.ts`: 1 test |
| [#3](https://github.com/RandomIv/greedbound/issues/3) | Locked shop offers keep their old price (no wave growth, Iron Will discount carries over) | medium | T03, observation 1 |
| [#4](https://github.com/RandomIv/greedbound/issues/4) | A locked 5th offer (Silence contract) disappears in the next shop | low | T03/T04, observation 2 |
| [#5](https://github.com/RandomIv/greedbound/issues/5) | Volatile scroll says "Hazards appear twice as often"; GDD and code: twice as many hazards | low | T04, observation 4 |
| [#6](https://github.com/RandomIv/greedbound/issues/6) | README and Arsenal comment say "up to 6 weapons"; the game has 3 slots | low (docs) | observation 3 |
| [#7](https://github.com/RandomIv/greedbound/issues/7) | Chrome console shows a favicon.ico 404 error on every load | low | playtest in Chrome |

**#1**: `Waves.spawn()` never checks the time left, so every regular wave starts 2 spawns in its last 2 s and sends 2 more enemies than `15 × 1.12^(n−1)` (17 instead of 15 on wave 1, 67 instead of 65 on wave 14). In the browser, wave 1 still started spawns with 1.4 s and 0.2 s left.

**#2**: `coinValue()` adds 1 for greed instead of doubling the coin, so under Bloodlust a greedy coin pays 3 instead of 4. The issue also notes a small float rounding loss in the coin carry. It didn't come up in the playtest, because no greed item was bought.

**#3**: `ShopScene.firstRoll()` copies a locked offer with its old price. Oiled Trigger (base 13) was locked for 13 in the shop before wave 2, and still cost 13 in the shop before wave 5, where the GDD price is 17. Rusty Magnet, locked in the Iron Will shop for 9, still cost 9 a shop later, where the GDD price is 13.

**#4**: after Silence (5 offers), the 5th offer was locked (Pistol). The next shop had 4 slots, and the Pistol was gone.

**#5**: barrels and spike traps are doubled in number, not in frequency, so the scroll text doesn't match the GDD or the game.

**#6**: documentation only.

**#7**: real Chrome requests `/favicon.ico`, the game has none, and the console shows a red 404 error on every load. The smoke test misses it because Playwright's bundled headless Chromium doesn't request a favicon.

### Observations

The four observations from the automated run were checked in the browser on Dec 11:

1. **A locked offer keeps its old price.** Confirmed, filed as [#3](https://github.com/RandomIv/greedbound/issues/3). Screenshots: [`T03-offer-locked.png`](evidence/T03-offer-locked.png), [`T03-locked-offer-next-shop.png`](evidence/T03-locked-offer-next-shop.png), [`OBS1-locked-prices-shop-5.png`](evidence/OBS1-locked-prices-shop-5.png).
2. **A locked 5th offer is lost after Silence.** Confirmed, filed as [#4](https://github.com/RandomIv/greedbound/issues/4). Screenshots: [`OBS2-silence-5-offers-5th-locked.png`](evidence/OBS2-silence-5-offers-5th-locked.png), [`OBS2-next-shop-4-offers.png`](evidence/OBS2-next-shop-4-offers.png).
3. **Stale docs about weapon slots.** Confirmed: `README.md` line 66 and `src/systems/Arsenal.ts` line 8 say 6. The game refuses a 4th weapon ([`T03-4th-weapon-refused.png`](evidence/T03-4th-weapon-refused.png)). Filed as [#6](https://github.com/RandomIv/greedbound/issues/6).
4. **Volatile wording.** Confirmed. The scroll says "Hazards appear twice as often". Wave 4 had 8 barrels instead of 4, all placed at the start ([`T04-volatile-barrels.png`](evidence/T04-volatile-barrels.png)). On wave 13 lava opened every 2.5 s instead of 5 s, with up to 4 pools at once (normal limit 3, doubled limit 6). The count matches the GDD; the text doesn't. Filed as [#5](https://github.com/RandomIv/greedbound/issues/5).

Also noticed during the playtest, not filed:

- **Continue re-rolls the shop.** After closing and reopening the tab (T12), the shop rolls new unlocked offers, because the run is saved when the shop opens, before the offers are rolled. Closing the tab works as a free reroll, and anything bought before closing is lost. This matches "the run is saved at the start of every shop visit", but the team may want to save the rolled offers too.
- **Barrel chains are rare.** Barrels are placed at least 40 px apart and the blast radius is 57 px. On waves 1–4 the closest pairs were 130, 163, 36 and 120 px apart, so a natural chain only happens now and then. The chain itself works (T07).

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

Taken during the manual scenarios (Dec 11, Chrome, 1280×720, dev build):

| Scenario | Files |
|---|---|
| T01 | [`T01-hero-select-mercenary.png`](evidence/T01-hero-select-mercenary.png), [`T01-hero-select-brawler.png`](evidence/T01-hero-select-brawler.png), [`T01-hero-select-sharpshooter.png`](evidence/T01-hero-select-sharpshooter.png), [`T01-intro-story.png`](evidence/T01-intro-story.png), [`T01-mercenary-wave-1.png`](evidence/T01-mercenary-wave-1.png), [`T01-brawler-wave-1.png`](evidence/T01-brawler-wave-1.png), [`T01-sharpshooter-wave-1.png`](evidence/T01-sharpshooter-wave-1.png) |
| T02 | [`T02-wave-1-standing-still.png`](evidence/T02-wave-1-standing-still.png), [`T02-shop-after-wave-1.png`](evidence/T02-shop-after-wave-1.png) |
| T03 | [`T03-shop-start.png`](evidence/T03-shop-start.png), [`T03-after-two-rerolls.png`](evidence/T03-after-two-rerolls.png), [`T03-4th-weapon-refused.png`](evidence/T03-4th-weapon-refused.png), [`T03-weapon-sold.png`](evidence/T03-weapon-sold.png), [`T03-offer-locked.png`](evidence/T03-offer-locked.png), [`T03-locked-offer-next-shop.png`](evidence/T03-locked-offer-next-shop.png) |
| T04 | [`T04-contract-scrolls-wave-2.png`](evidence/T04-contract-scrolls-wave-2.png), [`T04-tax-hud.png`](evidence/T04-tax-hud.png), [`T04-iron-will-discount-shop.png`](evidence/T04-iron-will-discount-shop.png), [`T04-volatile-barrels.png`](evidence/T04-volatile-barrels.png), [`T04-overtime-timer.png`](evidence/T04-overtime-timer.png), [`T04-overtime-rare-offer.png`](evidence/T04-overtime-rare-offer.png), [`T04-darkness-wave-11.png`](evidence/T04-darkness-wave-11.png), [`T04-elite-hunt-chest.png`](evidence/T04-elite-hunt-chest.png), [`T04-horde-free-reroll.png`](evidence/T04-horde-free-reroll.png) |
| T05 | [`T05-contract-scrolls.png`](evidence/T05-contract-scrolls.png), [`T05-declined-wave-2.png`](evidence/T05-declined-wave-2.png) |
| T06 | [`T06-shrine-magnet.png`](evidence/T06-shrine-magnet.png), [`T06-shrine-aegis.png`](evidence/T06-shrine-aegis.png), [`T06-shrine-piercing.png`](evidence/T06-shrine-piercing.png) |
| T07 | [`T07-barrel-chain.png`](evidence/T07-barrel-chain.png) |
| T08 | [`T08-spike-trap-hits-enemy.png`](evidence/T08-spike-trap-hits-enemy.png), [`T08-lava-burns-enemy.png`](evidence/T08-lava-burns-enemy.png) |
| T09 | [`T09-sentinel-arrives.png`](evidence/T09-sentinel-arrives.png), [`T09-sentinel-attack.png`](evidence/T09-sentinel-attack.png), [`T09-sentinel-last-words.png`](evidence/T09-sentinel-last-words.png), [`T09-warden-arrives.png`](evidence/T09-warden-arrives.png), [`T09-warden-attack.png`](evidence/T09-warden-attack.png), [`T09-warden-last-words.png`](evidence/T09-warden-last-words.png) |
| T10 | [`T10-maw-phase-1.png`](evidence/T10-maw-phase-1.png), [`T10-maw-phase-2-acid-rain.png`](evidence/T10-maw-phase-2-acid-rain.png), [`T10-maw-phase-3.png`](evidence/T10-maw-phase-3.png), [`T10-seal-breaks.png`](evidence/T10-seal-breaks.png), [`T10-outro.png`](evidence/T10-outro.png), [`T10-results-won.png`](evidence/T10-results-won.png) |
| T11 | [`T11-results-died.png`](evidence/T11-results-died.png), [`T11-records-menu.png`](evidence/T11-records-menu.png) |
| T12 | [`T12-shop-before-closing.png`](evidence/T12-shop-before-closing.png), [`T12-menu-continue.png`](evidence/T12-menu-continue.png), [`T12-resumed-shop.png`](evidence/T12-resumed-shop.png) |
| T13 | [`T13-wave-14-horde.png`](evidence/T13-wave-14-horde.png) |
| Observations | [`OBS1-locked-prices-shop-5.png`](evidence/OBS1-locked-prices-shop-5.png), [`OBS2-silence-5-offers-5th-locked.png`](evidence/OBS2-silence-5-offers-5th-locked.png), [`OBS2-next-shop-4-offers.png`](evidence/OBS2-next-shop-4-offers.png) |

## Manual test scenarios (T01–T13)

Played on the dev build (`npm run dev`), where **N** skips a wave or kills the guardian. Tester: Yaryk.

| ID | Scenario | Expected result | Date | Browser | Status | Evidence | Bug link |
|---|---|---|---|---|---|---|---|
| T01 | Start a run with each hero | Correct weapon and stats; intro plays; wave 1 begins | 2026-12-11 | Chromium / Chrome | Pass | [`T01-hero-select-brawler.png`](evidence/T01-hero-select-brawler.png), [`T01-intro-story.png`](evidence/T01-intro-story.png), [`T01-mercenary-wave-1.png`](evidence/T01-mercenary-wave-1.png), [`T01-brawler-wave-1.png`](evidence/T01-brawler-wave-1.png), [`T01-sharpshooter-wave-1.png`](evidence/T01-sharpshooter-wave-1.png) | |
| T02 | Survive wave 1 without moving | The weapon fires on its own; coins drop; the shop opens after 20 s | 2026-12-11 | Chromium / Chrome | Pass | [`T02-wave-1-standing-still.png`](evidence/T02-wave-1-standing-still.png), [`T02-shop-after-wave-1.png`](evidence/T02-shop-after-wave-1.png) | [#1](https://github.com/RandomIv/greedbound/issues/1) (spawns in the last 2 s) |
| T03 | Buy, sell, reroll and lock in the shop | Coins and build update; the locked offer appears in the next shop; a 4th weapon is refused | 2026-12-11 | Chromium / Chrome | Fail | [`T03-4th-weapon-refused.png`](evidence/T03-4th-weapon-refused.png), [`T03-weapon-sold.png`](evidence/T03-weapon-sold.png), [`T03-offer-locked.png`](evidence/T03-offer-locked.png), [`T03-locked-offer-next-shop.png`](evidence/T03-locked-offer-next-shop.png), [`OBS1-locked-prices-shop-5.png`](evidence/OBS1-locked-prices-shop-5.png) | [#3](https://github.com/RandomIv/greedbound/issues/3), [#4](https://github.com/RandomIv/greedbound/issues/4) |
| T04 | Sign each contract once | Penalty and reward work as described; the HUD shows the contract | 2026-12-11 | Chromium / Chrome | Pass | [`T04-tax-hud.png`](evidence/T04-tax-hud.png), [`T04-iron-will-discount-shop.png`](evidence/T04-iron-will-discount-shop.png), [`T04-darkness-wave-11.png`](evidence/T04-darkness-wave-11.png), [`T04-overtime-rare-offer.png`](evidence/T04-overtime-rare-offer.png), [`T04-elite-hunt-chest.png`](evidence/T04-elite-hunt-chest.png), [`T04-horde-free-reroll.png`](evidence/T04-horde-free-reroll.png), [`OBS2-silence-5-offers-5th-locked.png`](evidence/OBS2-silence-5-offers-5th-locked.png) | [#5](https://github.com/RandomIv/greedbound/issues/5) (scroll text) |
| T05 | Decline both contracts | The wave runs with no modifiers | 2026-12-11 | Chromium / Chrome | Pass | [`T05-contract-scrolls.png`](evidence/T05-contract-scrolls.png), [`T05-declined-wave-2.png`](evidence/T05-declined-wave-2.png) | |
| T06 | Pick up each shrine type | Buff icon and timer appear; the effect is visible; it ends on time | 2026-12-11 | Chromium / Chrome | Pass | [`T06-shrine-magnet.png`](evidence/T06-shrine-magnet.png), [`T06-shrine-aegis.png`](evidence/T06-shrine-aegis.png), [`T06-shrine-piercing.png`](evidence/T06-shrine-piercing.png) | |
| T07 | Shoot a barrel near enemies and near the hero | The blast hurts both; nearby barrels chain | 2026-12-11 | Chromium / Chrome | Pass | [`T07-barrel-chain.png`](evidence/T07-barrel-chain.png) | |
| T08 | Lure enemies into spike traps and lava | Enemies take damage and can die there | 2026-12-11 | Chromium / Chrome | Pass | [`T08-spike-trap-hits-enemy.png`](evidence/T08-spike-trap-hits-enemy.png), [`T08-lava-burns-enemy.png`](evidence/T08-lava-burns-enemy.png) | |
| T09 | Reach waves 5 and 10 | Sentinel and Warden appear with their attacks; no contract before them; the hero falls to the next layer | 2026-12-11 | Chromium / Chrome | Pass | [`T09-sentinel-attack.png`](evidence/T09-sentinel-attack.png), [`T09-sentinel-last-words.png`](evidence/T09-sentinel-last-words.png), [`T09-warden-arrives.png`](evidence/T09-warden-arrives.png), [`T09-warden-attack.png`](evidence/T09-warden-attack.png) | |
| T10 | Defeat the Pit Maw on wave 15 | Phases change at 66% and 33% HP; the outro plays, then the results | 2026-12-11 | Chromium / Chrome | Pass | [`T10-maw-phase-1.png`](evidence/T10-maw-phase-1.png), [`T10-maw-phase-2-acid-rain.png`](evidence/T10-maw-phase-2-acid-rain.png), [`T10-maw-phase-3.png`](evidence/T10-maw-phase-3.png), [`T10-outro.png`](evidence/T10-outro.png), [`T10-results-won.png`](evidence/T10-results-won.png) | |
| T11 | Lose all HP | Results show wave, kills and coins; records update | 2026-12-11 | Chromium / Chrome | Pass | [`T11-results-died.png`](evidence/T11-results-died.png), [`T11-records-menu.png`](evidence/T11-records-menu.png) | |
| T12 | Close the tab in the shop and reopen | Continue resumes the run from the same shop | 2026-12-11 | Chromium / Chrome | Pass | [`T12-shop-before-closing.png`](evidence/T12-shop-before-closing.png), [`T12-menu-continue.png`](evidence/T12-menu-continue.png), [`T12-resumed-shop.png`](evidence/T12-resumed-shop.png) | |
| T13 | Play wave 14 with the Horde contract | Frame rate stays at or near 60 FPS in Chrome | 2026-12-11 | Chromium / Chrome | Pass | [`T13-wave-14-horde.png`](evidence/T13-wave-14-horde.png) | |

Result: **12 Pass, 1 Fail.** Seven issues are open: #1–#2 from the automated tests, #3–#7 from the playtest.

### What was checked in each scenario

- **T01:** all three heroes. Each starts with only their own weapon: Mercenary the pistol, Brawler the shotgun, Sharpshooter the rifle. Their stats match `heroes.json` and the GDD: Mercenary 30 HP and 105% damage; Brawler 35 HP, armor 2 and 80% range; Sharpshooter 27 HP, 125% range and 10% crit. The 5-page intro plays, and wave 1 starts after it.
- **T02:** the hero stood still for the whole wave. The pistol fired 35 shots and killed 10 crawlers, and 10 coins were collected. Measured with the game clock, wave 1 lasted exactly 20.00 s and the shop opened 2.2 s after "Wave 1 cleared". Bug #1 showed up here too: new spawn crosses appeared with 1.4 s and 0.2 s left.
- **T03:**
  - A purchase with 0 coins was refused ("Not enough coins").
  - Rerolls cost 3, then 4, and new offers appeared.
  - Two weapons were bought (coins and the build changed), then a 4th weapon was refused with "No free weapon slot (3 max), sell one first".
  - The Shotgun sold for 15, which is 50% of 30.
  - Heart Stone raised max HP from 30 to 38.
  - A locked offer was still in the next shop, but with its old price, so **Fail**: [#3](https://github.com/RandomIv/greedbound/issues/3), plus [#4](https://github.com/RandomIv/greedbound/issues/4) for the 5th slot.
- **T04:** all 10 contracts were signed in one run.
  - Tax: coins went from 422 to 337 (−20%), and a free Oiled Trigger was added.
  - Iron Will: regen and heal-on-kill were 0, and the next shop was 25% cheaper (9 instead of 12).
  - Volatile: twice the barrels and lava pools, coins ×1.5.
  - Silence: no shrine appeared in 35 s, and the next shop had 5 offers.
  - Bloodlust: enemies moved at 1.30× speed and each coin was worth 2.
  - Glass Cannon: damage went from 105% to 136.5%, and a 4-damage hit took 6 HP.
  - Overtime: wave 3 lasted 41 s instead of 26 s, and the next shop had a Rare (Berserk Mask).
  - Darkness: only a small circle was lit, coins ×1.5.
  - Elite Hunt: 2 extra elites spawned, and each elite killed dropped a chest (2 of 2).
  - Horde: spawn interval 585 ms instead of 877 ms, coins ×1.3, and the next shop showed "Reroll FREE", then 16.
  - The HUD showed every contract, and the two offers were always different and never the last signed one, on every contract screen in all the runs.
  - [#5](https://github.com/RandomIv/greedbound/issues/5) is about the scroll text only.
- **T05:** after declining, `waveMods` stayed at their defaults, the HUD showed no contract, wave 2 lasted the normal 23 s, and the hero's damage and damage taken stayed at ×1.
- **T06:**
  - Magnet: pickup radius 4192 px, so all coins fly in; ended after 5.00 s.
  - Aegis: 3 blocks, icon with "3"; ended after 10.00 s.
  - Piercing: +3 pierce; ended after 8.00 s, also when picked up again.
  - Each buff showed its icon and timer bar under the HP bar. A few buffs were cut short when the wave ended, which is by design.
- **T07:**
  - A barrel hit twice by the hero's shots went off and killed a crawler (40 damage).
  - A blast next to the hero took 15 HP.
  - A barrel 40 px away went off 0.15 s later without being hit.
- **T08:**
  - Spike traps hit enemies for 12 (crawler 54 → 42) and the hero too.
  - Lava hit crawlers, splitters and brutes 70 times for 5 every 0.5 s.
  - A 6-HP crawler died on spikes, and a 4-HP crawler died in lava.
- **T09:**
  - No contract screen came up before waves 5, 10 or 15.
  - The Sentinel threw rocks with red landing circles and called crawlers, and lost HP from the hero's weapons (475 → 315 in 9 s).
  - The Warden used rune rings, a shield bash and called bats.
  - The HUD showed each guardian's name and HP bar and no timer.
  - After each guardian: last words, "The seal weakens.", "The floor gives way...", then the hero landed in the Caves and then the Volcano.
- **T10:**
  - Phase 1: only acid rings and bites.
  - At 66%: "The Pit Maw rages", and acid rain opened 13 lava pools.
  - At 33%: "The Pit Maw calls the deep", it summoned elites, rings grew from 12 to 16 shots, and the time between attacks dropped from about 3.2 s to 2.45 s.
  - The seal broke, the 6-page outro played, and then "THE SEAL IS BROKEN" results: wave 15, 267 kills, 828 coins, 11 contracts.
  - The Maw also lost HP from the hero's weapons (1192 → 1074 in 12 s).
- **T11:**
  - The Brawler died on wave 2. Results: "YOU DIED", wave 2/15, 1 kill, 0 coins earned, 0 contracts, plus a guide line.
  - Records went from 1 run / 267 kills to 2 runs / 268 kills; best wave 15 and 1 Mercenary win stayed.
  - After the won run, records showed best wave 15 and a Mercenary win.
  - A dead run isn't offered as Continue.
- **T12:** the tab was closed in the shop before wave 6 and reopened. The menu showed "Continue: Mercenary, wave 6", and Continue opened the shop before wave 6 in the Caves with the same coins (380), HP, 3 weapons, items and locked offers. See the observation above about the re-rolled offers.
- **T13:**
  - The whole of wave 14 with Horde was played: 98 spawns, up to 35 enemies at once.
  - In Chrome 158 on an Intel UHD 630 (Direct3D 11), frame times were recorded with `requestAnimationFrame` over 5600 frames.
  - Average **97.5 FPS** (the headless display runs at 120 Hz), the slowest 1% of frames at 39.8 FPS, 140 frames over 20 ms (2.5%), 10 over 33 ms, worst frame 50 ms.
  - Phaser's own counter said 67 FPS.
  - That's well above 60 on average, with a few short drops.

### How the scenarios were played

A temporary Playwright script (deleted after the run, so `npm run test:e2e` is still only the smoke test) started `npm run dev` and opened the game in Google Chrome 158 (headless, real GPU: Intel UHD 630 through Direct3D 11), at 1280×720. It played the way a person would: Enter, A/D and 1/2/3 on the hero select, WASD to move, 1/2/3 on the contract scrolls, R to reroll, L to lock, Esc to pause, N to skip waves or kill guardians, mouse clicks to buy and sell, and closing and reopening the tab for T12. The game's own modules and the HUD values were read in the page to check numbers. Every screenshot was looked at by hand.

One long run with the Mercenary went from wave 1 to the win on wave 15 (T01–T04, T06, T09, T10, T12, T13). A second run with the Brawler covered T05 and T11. Short extra runs repeated T02, T05 and Overtime with the game clock, and covered the barrel chain, kills on spikes and in lava, Elite Hunt, Glass Cannon damage and guardian damage.

**Test hooks.** These were used only to reach a situation quickly, never to change what is being checked:

- Coins:
  - Shop before wave 2: coins set to 0 for the "not enough coins" check, then 600 added. Another 200 were added when they ran out while rerolling for weapon offers. This was for T03, and the extra coins also helped the hero survive.
- Hero HP:
  - In the long run the hero's HP was topped up to full whenever it fell below half (23 times). That run tests the scenarios, not the balance.
  - In T11, HP was set to 1 so the next hit was fatal.
- Contracts: the contract screen was restarted until the wanted contract was offered, so all 10 could be signed in one run. The two offers on screen were real each time.
- Pit Maw: in T10 it was damaged to 64% and then 30% HP with the game's own `Enemies.damage`, so each phase could be watched for about 12 s.
- Barrels (T07): one barrel was moved 40 px next to another and lit with two hits through `Barrels.onShot` to show the chain, because barrels hardly ever start that close.
- Spikes and lava (T08): for the "can die there" part, a 6-HP crawler was spawned on a spike trap and a 4-HP crawler in lava. The damage itself was seen on normal enemies.
- Elite Hunt: one elite was killed with `Enemies.kill` after 25 s, so two kills (and two chests) happened before the wave ended.

**A note on timing.** In the first long run, wave 1 took 34 s of real time instead of 20 s. The cause was the test script reading the page too often, which slowed the frame rate. Phaser then limits each frame step to 16.7 ms when the window is not focused (`TimeStep.smoothDelta`), so the game clock falls behind the real clock. With nothing reading the page, the game ran at 120 FPS and 1 game second = 1 real second, so all timings in this report use the game clock. In one Darkness wave of the long run, a screenshot 2.5 s in already showed "Wave 11 cleared". This didn't happen again in two more Darkness waves (waves 2 and 11), which ran their full length, so it is counted as a script mistake, not a game bug.
