# Game Design Document - Greedbound

Dec 13, 2026 · @Yulia · describes the final version of the game

## Game overview

Greedbound is a top-down browser arena shooter in the survivors-like genre: a short wave-survival roguelite built around positioning and shop decisions. The hero attacks automatically, the player moves and dodges, and between waves the player spends coins in the guide's shop. A run is 15 waves on three layers of an underground pit, and each layer ends with a guardian fight.

Three systems set it apart from other games in the genre:

- **Wave contracts:** before a wave the player can sign a deal that makes the wave harder and pays a reward.

- **Power-up shrines** appear mid-wave and give short, strong buffs, pulling the player out of safe spots.

- **Layer hazards** (powder barrels, spike traps, lava pools) hurt enemies and the hero alike, so the floor itself becomes a weapon.

### Game information

| Item            | Details                                                                                               |
|-----------------|-------------------------------------------------------------------------------------------------------|
| Title           | Greedbound                                                                                            |
| Genre           | Top-down arena shooter, wave-survival roguelite (survivors-like)                                      |
| Platform        | Desktop web browser (Chrome, Firefox, Edge), keyboard and mouse                                       |
| Technology      | TypeScript, Phaser 3, Vite                                                                            |
| Players         | Single-player                                                                                         |
| Run length      | About 15 to 20 minutes (15 waves plus shop visits)                                                    |
| Target audience | 12+; fans of survivors-like and roguelite games and of short replayable runs; cartoon violence, no blood |
| Art style       | 2D pixel art drawn in code; sound and music synthesized in code; no third-party assets                |
| Monetization    | None: free educational project                                                                        |
| Course          | Fundamentals of Computer Game Development, 2026                                                       |

### Team

| Member | Role                           | Main area                                                                       |
|--------|--------------------------------|---------------------------------------------------------------------------------|
| Sasha  | Core developer, tech lead      | Hero, weapons, enemies, waves, guardians, hazards, architecture, sprites, story |
| Vlad   | Systems and UI developer       | Stat modifiers, shop, items, contracts, shrines, UI, saving, sound, lighting    |
| Yulia  | Game designer, project manager | GDD, development plan, balance data                                             |
| Yaryk  | QA engineer                    | Test scenarios, automated tests, bug reports, evidence                          |

The detailed split by feature is in the Team and work split section.

## Gameplay loop

The player wins by clearing all 15 waves and killing the last guardian; the run ends at 0 HP. Each wave is a timed fight, and each shop visit turns coins into a stronger build for the next, harder wave. Every fifth wave is a guardian fight with no timer; killing the guardian drops the hero to the next layer.

### Objectives

- **Short term:** survive the wave timer, collect coins, use shrines and hazards to your advantage.

- **Mid term:** build a strong set of weapons and items in the shop, and sign contracts you can handle.

- **Long term:** beat the three guardians on waves 5, 10 and 15, and set a new best wave.

### Story

Every tavern tells of the Pit under a ruined city, and of a treasure at its bottom that no one has carried out. The three fighters come for it. At the edge of the Pit a hooded guide with a lantern and a ledger is waiting. He says he came for the treasure once, gave up, and now sells what the others left behind. He goes down with the hero and runs the shop between waves.

Each layer is guarded by a construct built by an ancient people: the Sentinel in the dirt, the Warden in the caves, the Pit Maw in the volcano. Their last words are the only honest voices in the Pit:

- **Sentinel:** "Turn... back. The seal... must hold."
- **Warden:** "You were warned. The one beside you... is not your friend."
- **Pit Maw:** "A thousand years I held it shut... and you opened it... for coins."

**The twist:** there is no treasure. The guardians were keeping a seal shut over a being imprisoned at the bottom, and every guardian the hero kills weakens it. The guide is the being's servant; he has led fighters down before, and the things in his shop are theirs. When the last guardian falls the seal breaks, and the hero's greed ends the world.

The story is told through:

- intro and outro pages (with a line for each hero);
- 30 guide lines in the shop, 10 per layer, that slide from salesman to far too eager;
- a guide line before each guardian, where he lies about what it is, and one after each fall;
- the guardians' last words in the fight;
- the art: seal carvings that get clearer with depth, the seal itself in the volcano, and the guide's sprite, which turns more sinister on each layer.

All story text is in src/data/story.json.

### Gameplay flow

1. The player opens the game page and presses Play (or Continue, if a run is saved) in the main menu.

2. The player picks one of three heroes; each has his own starting weapon and stat bonus. The intro pages follow.

3. The run starts on the first layer. Each wave:
   - **Shop** (before every wave except wave 1): buy, sell, reroll or lock offers.
   - **Contract** (before regular waves from wave 2, never before a guardian): sign one of two offers or decline.
   - **Fight:** enemies appear at red crosses, the hero fires on his own, the player moves, grabs shrines and lures enemies into hazards. When the timer ends, enemies vanish and the coins left on the floor fly to the hero.

4. On waves 5 and 10 the guardian falls, the floor gives way and the hero lands on the next layer. On wave 15 the seal breaks and the outro plays.

5. Win or lose, a results screen shows the wave reached, kills, coins earned and contracts completed, and updates the records.

## Core mechanics

The player only controls movement; weapons aim and fire on their own, so skill means positioning, dodging and choosing what to buy. All numbers below are in the JSON files in src/data/. Distances are world pixels: the camera zoom is 3, so one world pixel is 3 screen pixels.

### Controls (PC, keyboard and mouse)

| Key              | Action                            | Key         | Action                        |
|------------------|-----------------------------------|-------------|-------------------------------|
| W A S D / arrows | Move                              | Mouse click | Menus, shop, contracts        |
| Esc / P          | Pause                             | 1 / 2 / 3   | Sign contract 1, 2 or decline |
| R (shop)         | Reroll offers                     | L (shop)    | Lock hovered offer            |
| Enter            | Start / next                      | M           | Mute sound                    |
| A / D (select)   | Choose a hero                     | G (menu)    | Sprite gallery                |

Shrines and chests are picked up by walking over them. Mobile and gamepad are not supported.

### Combat

- The hero starts with one weapon and can carry up to 3, including copies of the same weapon. Each weapon picks a target in its range and fires on its own cooldown: a guardian within 140 px comes first, otherwise the nearest enemy.

- Weapon stats: damage, cooldown, range, projectile speed, pierce (enemies hit per shot), pellets, spread, knockback.

- Hero stats: max HP, HP regeneration, armor (flat damage reduction), move speed, damage %, attack speed %, crit chance (a crit does double damage), range %, pickup radius, extra projectiles, extra pierce, burn chance, luck (better shop rarities), greed (chance that a coin counts twice), heal on kill.

- After taking a hit the hero is invulnerable for 0.5 s and flashes.

- Burning enemies take 3 damage per second for 3 s.

### Heroes

Base stats for all heroes: 30 max HP, 0 armor, speed 85, pickup radius 48.

| Hero         | Weapon  | Bonus                 | Drawback        |
|--------------|---------|-----------------------|-----------------|
| Mercenary    | Pistol  | +5% to all damage     | None (balanced) |
| Brawler      | Shotgun | +5 max HP, +2 armor   | −20% range      |
| Sharpshooter | Rifle   | +25% range, +10% crit | −3 max HP       |

### Weapons

| Weapon  | Damage        | Cooldown | Range  | Special                             | Shop price |
|---------|---------------|----------|--------|-------------------------------------|------------|
| Pistol  | 8             | 0.48 s   | 190 px | None                                | 15         |
| Shotgun | 4 × 5 pellets | 0.72 s   | 105 px | Wide spread, strong knockback       | 30         |
| Rifle   | 20            | 0.84 s   | 310 px | Pierces 3 enemies, fast round       | 35         |

The weapons grow through shop items instead of tiers: extra bullets, extra pierce, fire, attack speed (see Shop).

### Enemies

| Enemy    | Behavior                                                         | HP | Damage | First wave | Coins |
|----------|------------------------------------------------------------------|----|--------|------------|-------|
| Crawler  | Walks straight at the hero                                       | 24 | 4      | 1          | 1     |
| Bat      | Fast, flies in zigzags                                           | 8  | 3      | 3          | 1     |
| Spitter  | Keeps its distance and spits acid globs                          | 32 | 3 (5 per glob) | 5  | 2     |
| Brute    | Slow; winds up for 0.8 s, then charges in a line                 | 80 | 6      | 7          | 4     |
| Splitter | Tears into two Crawlers on death                                 | 48 | 4      | 9          | 3     |
| Elite    | Any regular type: ×3 HP, ×1.5 size, gold glow, harder to push    | -  | -      | 6          | 10    |

- Enemies appear at red crosses at least 150 px from the hero, so a spawn never hits him.
- Each spawn picks a type by weight among the types already unlocked, so early types stay common.
- At most 150 enemies are alive at once.
- Enemies walk into hazards like the hero does and take the same damage.

### Layers, waves and guardians

| Layer       | Waves  | Hazard       | Guardian (wave) |
|-------------|--------|--------------|-----------------|
| The Dirt    | 1-5    | Powder barrels | Sentinel (5)  |
| The Caves   | 6-10   | Spike traps  | Warden (10)     |
| The Volcano | 11-15  | Lava pools   | Pit Maw (15)    |

- **Regular waves:** 20 s on wave 1, +3 s per wave, up to 60 s. The last 2 s are quiet (no new spawns).

- **Guardian waves:** no timer; the wave ends when the guardian dies. Small enemies keep coming (at most 7 at once). When the guardian falls, its last words appear, then "The seal weakens", and every other enemy dies with it.

- **Sentinel (500 HP),** guardian of the dirt:
  - a slam when the hero is close, over a red circle;
  - three rocks thrown in an arc when he is far, with red circles where they land; the rocks also hurt enemies;
  - every third attack calls up 3 Crawlers.

- **Warden (800 HP),** guardian of the caves:
  - a shield bash when the hero is close: a wind-up, then a dash that throws the hero back;
  - rings of rune bolts that turn with each burst;
  - every fourth attack calls 4 Bats.

- **Pit Maw (1200 HP),** guardian of the volcano. It bursts out of the floor in the middle of the arena and does not move. Three phases:
  - above 66% HP: acid rings and a bite lunge down a red lane;
  - above 33%: adds acid rain that opens lava pools where it lands;
  - below 33%: also summons 2 elites, fires larger rings and attacks faster.

## Original features

Contracts, shrines and hazards are what make Greedbound more than a standard survivors-like. Each one reuses systems the game needs anyway (stat modifiers, timers, spawners), so they add variety without a large code cost.

### Wave contracts

Before every regular wave from wave 2, the guide offers two random contracts. The player signs one or declines both. The signed contract is shown at the top right during the wave; its penalty ends with the wave, and its reward applies to that wave or to the next shop.

| Contract     | Penalty during the wave                    | Reward                                     |
|--------------|--------------------------------------------|--------------------------------------------|
| Bloodlust    | Enemies move 30% faster                    | Coins ×2 this wave                         |
| Darkness     | Only a small circle around the hero is lit | Coins ×1.5 this wave                       |
| Iron Will    | No HP regeneration or healing              | Next shop 25% cheaper                      |
| Horde        | 50% more enemies                           | Coins ×1.3 and 1 free reroll               |
| Glass Cannon | Hero takes 50% more damage                 | Hero deals 30% more damage                 |
| Overtime     | Wave lasts 15 s longer                     | One guaranteed Rare offer in the next shop |
| Volatile     | Twice as many hazards                      | Coins ×1.5 this wave                       |
| Elite Hunt   | Two extra elites spawn                     | Every elite drops a loot chest             |
| Silence      | No shrines this wave                       | Next shop shows 5 offers instead of 4      |
| Tax          | Lose 20% of your coins now                 | One free random stat item                  |

The two offered contracts are always different, and the contract signed on the last wave is not offered again.

### Power-up shrines

A shrine appears at a random spot during a wave, glows for 10 s (blinking for the last 3 s) and then fades. Walking over it gives a short buff. Shrines often appear away from the hero, so grabbing one is a risk.

- A spawn check every 12 s with a 60% chance; at most 1 shrine on the floor (2 from wave 8).
- A shrine never appears within 71 px of the hero.
- Buffs of different types stack; the same type again resets its timer.
- Active buffs show as icons with a timer under the coins.
- The shrines are built by the same ancient people as the guardians and carry the seal's runes.

| Shrine   | Effect                                                   | Duration   |
|----------|----------------------------------------------------------|------------|
| Magnet   | All coins on the floor fly to the hero; pickup radius ×4 | 5 s        |
| Aegis    | Blocks the next 3 hits                                   | Up to 10 s |
| Piercing | Every projectile passes through 3 more enemies           | 8 s        |

### Layer hazards

Each layer has its own hazard. Hazards damage everyone they touch, enemies included: luring a crowd into lava or next to a barrel is a core tactic, and a careless player gets hurt the same way.

| Hazard        | Layer   | Behavior                                                                                     | Damage                     |
|---------------|---------|----------------------------------------------------------------------------------------------|----------------------------|
| Powder barrel | Dirt    | 3 to 6 placed at the start of a wave; the first hit lights a 1.6 s fuse, a second hit sets it off at once; radius 57 px, so nearby barrels chain | 40 to enemies, 15 to the hero |
| Spike trap    | Caves   | Floor plates in groups; down for 3 s, a click 0.4 s before, up for 1 s; 3 armed groups on wave 6, one more each wave | 12 per hit |
| Lava pool     | Volcano | A glowing circle for 1.5 s, then burns for 8 s; a new one opens every 5 s, often near the hero; up to 1 at once on wave 11, rising to 4 | 10 per second |

The Volatile contract doubles the hazard count. The Pit Maw's acid rain opens extra lava pools.

## Progression and economy

The hero grows stronger only through the shop, and enemies grow stronger every wave, so the player must keep buying well to keep up. Prices also rise with the wave, so spending early pays off.

### Coins

- Enemies drop coins on death (see the Enemies table). Guardians drop 15, 20 and 30.
- Coins stay on the floor until the hero comes within the pickup radius.
- When a wave ends, all coins left on the floor fly to the hero.
- Contracts multiply coin value; the greed stat makes a coin count twice by chance.

### Shop

The shop opens before every wave except the first, on top of the paused game. It shows 4 offers (weapons and items), the hero's build and stats, and a guide line.

- **Buy:** the offer joins the build. A weapon needs a free slot (3 slots).
- **Sell:** click a weapon in the build to sell it for 50% of its current price. The hero always keeps at least one weapon.
- **Reroll:** new offers for 2 coins + 1 per wave; each extra reroll in the same shop costs 1 more.
- **Lock:** a locked offer stays for the next shop.
- **Prices:** base price × (1 + 0.1 × (wave − 1)).

| Rarity    | Chance on wave 1 | Chance on wave 14 | Example                                 |
|-----------|------------------|-------------------|-----------------------------------------|
| Common    | 85%              | 40%               | Bandage: +3 max HP                      |
| Uncommon  | 15%              | 35%               | Quick Hands: +12% attack speed          |
| Rare      | 0%               | 20%               | Drill Bits: +1 pierce on all weapons    |
| Legendary | 0%               | 5%                | Twin Fang: +1 bullet per shot, +15% attack speed |

Chances change in a straight line from wave 1 to wave 14. Luck moves chance from Common to the higher rarities.

There are 23 items and 3 weapons in the shop (src/data/items.json). Items are passive stat modifiers and stack, for example:

- Worn Boots (+6 move speed), Herb Pouch (+0.25 HP per second), Rusty Magnet (+20% pickup radius);
- Torch Oil (8% chance to set enemies on fire), Bat Fang (10% chance to heal 1 HP on a kill), Fat Purse (15% chance a coin counts twice);
- Split Barrel (+1 bullet per shot, −10% damage), Berserker Mask (+25% damage, −5 max HP);
- Crown of Greed (50% chance a coin counts twice, +20 luck), Dragon Heart (+20 max HP, 15% burn chance).

### Loot chests

An elite drops a chest with a 35% chance (always under the Elite Hunt contract). Walking over it opens it: a free random item (a little better than the shop's) and 6 coins.

### Enemy scaling

Every wave, enemy HP, damage and count go up, and new enemy types join. For wave number n:

```
HP(n) = HP_base * (1 + 0.25 * (n - 1))
Damage(n) = Damage_base * (1 + 0.12 * (n - 1))
Enemies per wave(n) = 15 * 1.12^(n - 1)
```

On wave 14 an enemy has 4.25 times its base HP and about 2.6 times its base damage, and about 65 enemies spawn. Elites appear from wave 6 with a 5% chance per spawn, rising by 1% per wave. Guardian HP does not scale.

### Saving

The game saves to the browser's localStorage:

- the current run, at the start of every shop visit; Continue in the main menu resumes it from that shop;
- records: best wave, total runs, total kills, wins per hero (Records in the main menu);
- settings: sound on or off.

## Design style

Greedbound looks like a dark pit lit by the hero's light: earthy dirt, cold caves and a glowing volcano, with bright, readable enemies and effects. Everything is pixel art at 32×32, drawn in code.

| Setting        | Details                                                                                                    |
|----------------|------------------------------------------------------------------------------------------------------------|
| Description    | Three layers of a pit under a ruined city; each deeper layer is darker and more dangerous                  |
| Time and place | Timeless fantasy, always underground                                                                       |
| Art style      | 2D pixel art: heroes and enemies 32×32, guardians 64×64, floor tiles 16×16, coins and projectiles 8×8; camera zoom ×3. Light from the top left; shadows lean purple, highlights lean yellow |
| Lighting       | The pit is dark; light comes from the hero, shrines, lava and explosions. Each layer has its own darkness   |
| Camera         | Top-down, follows the hero; the arena (640×400 px) is about 1.5 screens wide and 1.7 screens tall           |
| Audio          | Synthesized sound effects, a background loop for each layer, a calm loop for menus and the shop, guardian music and a heavier track for the Pit Maw |

### Locations

| Location      | Description                                                                                          |
|---------------|------------------------------------------------------------------------------------------------------|
| The Dirt      | Dry earth with roots, cracks, rocks, skulls and an old pickaxe; a weathered tablet with the seal symbol |
| The Caves     | Wet cobblestones, stalagmites, glowing mushrooms, crystals and moss; a carved scene of the guardians around the seal |
| The Volcano   | Dark rock with lava veins, bones and ember vents; a glowing pillar and the seal itself, a huge glowing circle in the middle |
| Guide's stall | The shop screen between waves, with the guide's portrait and line                                    |
| Main menu     | Title, the three heroes and the enemies, Play / Continue and Records                                 |

### Characters

| Character    | Look                                                                                                       |
|--------------|------------------------------------------------------------------------------------------------------------|
| Mercenary    | Hooded fighter with a red scarf and a pistol; balanced silhouette                                          |
| Brawler      | Short, wide fighter in a steel bucket helmet with a red beard and a sawn-off shotgun                       |
| Sharpshooter | Thin figure in a long olive coat, wide hat and mustard scarf, with a scoped rifle                          |
| The guide    | Tall hooded figure with only his eyes visible, a lantern and a ledger. Three stages: green eyes; yellow eyes and a thin smile; red eyes, a smirk and light leaking through the robe |
| Sentinel     | Clay golem wrapped in roots, with a carved stone mask and heavy fists                                      |
| Warden       | Mossy stone golem with a tower shield that carries the seal                                                |
| Pit Maw      | Huge worm bound in an ancient rune collar, rising from a hole in the floor                                 |

Enemies use distinct colors per type (green Crawlers, purple Bats, yellow Spitters, red Brutes, blue Splitters) so the player can read the screen at a glance.

### Interface

- **HUD:** HP bar and coins at top left, shrine buffs under the coins; wave number and timer at top center; signed contract and kills at top right; the guardian's name and HP bar at the bottom center; big announcements in the middle ("Wave 3", "The seal weakens").
- **Telegraphs:** red crosses for spawns, red circles and lanes for guardian attacks, glowing circles for lava, a click and a flash before spike traps.
- **Shop:** 4 offer cards with name, rarity color, effect and price; the build (weapons and stats) below; Reroll, Lock and Next wave buttons; the guide's line.
- **Contract screen:** two scrolls with the penalty in red and the reward in green, plus Decline.
- **Other screens:** main menu, hero select with clickable cards, intro and outro pages, pause (resume, mute, quit), results, sprite gallery.

Visual references: Vampire Survivors (enemy density and readability), 20 Minutes Till Dawn (dark palette with bright effects).

## Technical design

Greedbound is a static web page built with TypeScript on top of Phaser, with no backend. Game rules live in pure TypeScript modules and balance numbers in JSON files, so the logic can be tested without a browser and tuned without touching code. Sprites and sounds are made by code too: build scripts turn them into PNG and WAV files before the game starts.

### Stack

- **Phaser 3:** scenes, rendering, input, Arcade physics (collisions, overlaps), tweens, sound.
- **TypeScript:** all code, with a type check (`npm run typecheck`).
- **Vite:** dev server and production build.
- **Node scripts:** `npm run sprites` builds the sprite sheets from art/, `npm run sounds` builds the sounds from sfx/; both run before `dev` and `build`.
- **Vitest, fast-check and Playwright:** automated tests (`npm test`, `npm run test:e2e`).
- **GitHub:** repository, Issues for bugs.

### Key decisions

- **Logic separate from Phaser:** scaling formulas, stats, shop rolls, prices, contract effects, economy, saving and guardian attack choice are pure functions in src/logic/. Systems and scenes call them and draw the result.
- **Data-driven balance** (explained in [balance.md](balance.md)): heroes, weapons, items, enemies, layers, hazards, shrines, contracts, the shop, the run settings and the story are JSON files in src/data/. Adding an item means adding an entry, not code.
- **Stat modifier system:** hero stats, items, shrine buffs and contracts all apply the same kind of modifier (stat, add or multiply, source). The game reads every stat through one function.
- **Systems and a composition root:** each part of the game is a system (Player, Weapons, Enemies, Waves, Guardians, Hazards, Coins, Shrines, Chests, Lighting, Effects). The game scene only builds them, connects collisions and updates them in order.
- **Event bus:** systems announce what happened through typed events (waveStarted, waveEnded, enemyKilled, eliteKilled, guardianDown, heroHurt, heroDied, runWon), so Sasha's and Vlad's code stays loosely coupled.
- **Object pooling:** enemies, projectiles and coins are reused from pools to keep 60 FPS with 150 enemies on screen.
- **Art and sound as code:** each sprite is a text grid, one character per pixel, with a shared palette; each sound is a recipe for a small synthesizer. No asset packs, so no license questions, and every art change is a readable diff.
- **Test shortcut:** in the dev build (`npm run dev`) the N key skips a wave or kills the guardian; the production build does not have it.

### Repository layout

/index.html, package.json, vite.config.ts  
/art/ sprites as text grids, palette and drawing helpers  
/sfx/ sound effects, ambient loops and music as synth recipes  
/tools/ sprite and sound build scripts, PNG and WAV encoders  
/public/assets/ built sprite sheets (PNG) and sounds (WAV)  
/src/main.ts Phaser config, scene list  
/src/config.ts, types.ts shared constants and types  
/src/core/ event bus, HUD state, UI helpers, animations, audio  
/src/data/ balance and story (.json)  
/src/logic/ scaling, stats, modifiers, combat, spawning, guardians, shop, items, contracts, economy, run, save, guide (pure TS)  
/src/systems/ game systems; guardians/ and hazards/ hold one file per guardian and hazard  
/src/scenes/ Boot, Menu, Select, Story, Game, Hud, Shop, Contract, Pause, Results, Gallery, World  
/tests/ unit, data, property-based, system and browser tests  
/docs/ this GDD, development plan, balance notes, presentation script, test report and evidence  
/CHANGELOG.md how the game grew from the first prototype

## Team and work split

Every feature has one owner who builds it and Yaryk as tester, so each member's contribution is visible in commits, documents and tests.

| Feature                                          | Owner | Specs and balance | Tester |
|--------------------------------------------------|-------|-------------------|--------|
| Project setup, architecture, event bus           | Sasha | -                 | Yaryk  |
| Hero, weapons, combat                            | Sasha | Yulia             | Yaryk  |
| Enemies, spawning, waves, scaling, elites        | Sasha | Yulia             | Yaryk  |
| Layers and falling between them                  | Sasha | Yulia             | Yaryk  |
| Sentinel, Warden and Pit Maw                     | Sasha | Yulia             | Yaryk  |
| Layer hazards                                    | Sasha | Yulia             | Yaryk  |
| All sprites and the sprite build                 | Sasha | -                 | -      |
| Story and guide lines                            | Sasha | Yulia             | -      |
| Stat modifier system                             | Vlad  | Yulia             | Yaryk  |
| Shop, items, reroll, lock, rarities, economy     | Vlad  | Yulia             | Yaryk  |
| Wave contracts                                   | Vlad  | Yulia             | Yaryk  |
| Shrines and loot chests                          | Vlad  | Yulia             | Yaryk  |
| Menus, hero select, HUD, shop, contract, pause, results, story screens | Vlad | Yulia | Yaryk |
| Saving and records                               | Vlad  | -                 | Yaryk  |
| Sound, music and lighting                        | Vlad  | -                 | Yaryk  |
| GDD, development plan, balance notes, changelog  | Yulia | -                 | -      |
| Balance JSON files                               | Yulia | -                 | Yaryk  |
| Test scenarios, automated tests, bug reports     | Yaryk | -                 | -      |

### Presentation (recorded, 10 to 15 minutes)

1. Yulia presents the concept, the story, the original features and the plan.
2. Sasha shows the architecture, the art made in code, the enemies, guardians and hazards.
3. Vlad shows the stat modifiers, the shop, contracts, shrines, the UI, sound and lighting.
4. Yaryk shows the test results and plays the main scenarios live.

## Testing plan

Yaryk tests the game on several levels: automated tests for the pure logic and the data, a browser smoke test, and manual scenarios for gameplay that needs a person playing. Every bug goes to GitHub Issues with steps, expected and actual result, and a screenshot or video.

### Automated tests

- **Unit tests (Vitest)** for src/logic/:
  - enemy scaling for waves 1, 5 and 14;
  - shop prices rise with the wave; reroll cost rises within one shop and resets in the next;
  - rarity rolls follow the wave's chances over many seeded rolls;
  - buying fails without enough coins or a free weapon slot; selling returns 50%;
  - locked offers carry over to the next shop;
  - each contract applies its penalty and reward, and is removed after the wave;
  - stat modifiers stack correctly; saving and loading a run returns the same run.
- **Data checks:** every item, contract, enemy and shrine in src/data/ has the fields the code expects.
- **Property-based tests:** rules that must always hold, checked on many random inputs: prices are never negative, the two offered contracts always differ.
- **System tests:** the real Waves and Arsenal systems run on a fake scene and a fake clock: wave timer, spawn rate, the enemy cap, elites, contracts that change the wave, weapon slots.
- **Browser smoke test (Playwright):** the game opens, a run starts, every screen loads and the console shows no errors.

### Manual test scenarios

| ID  | Scenario                                      | Expected result                                                   |
|-----|-----------------------------------------------|-------------------------------------------------------------------|
| T01 | Start a run with each hero                    | Correct weapon and stats; intro plays; wave 1 begins              |
| T02 | Survive wave 1 without moving                 | The weapon fires on its own; coins drop; the shop opens after 20 s |
| T03 | Buy, sell, reroll and lock in the shop        | Coins and build update; the locked offer appears in the next shop; a 4th weapon is refused |
| T04 | Sign each contract once                       | Penalty and reward work as described; the HUD shows the contract  |
| T05 | Decline both contracts                        | The wave runs with no modifiers                                   |
| T06 | Pick up each shrine type                      | Buff icon and timer appear; the effect is visible; it ends on time |
| T07 | Shoot a barrel near enemies and near the hero | The blast hurts both; nearby barrels chain                        |
| T08 | Lure enemies into spike traps and lava        | Enemies take damage and can die there                             |
| T09 | Reach waves 5 and 10                          | Sentinel and Warden appear with their attacks; no contract before them; the hero falls to the next layer |
| T10 | Defeat the Pit Maw on wave 15                 | Phases change at 66% and 33% HP; the outro plays, then the results |
| T11 | Lose all HP                                   | Results show wave, kills and coins; records update                |
| T12 | Close the tab in the shop and reopen          | Continue resumes the run from the same shop                       |
| T13 | Play wave 14 with the Horde contract          | Frame rate stays at or near 60 FPS in Chrome                      |

In the dev build the N key skips a wave, so the late scenarios do not need a full run.

### Evidence

- A test report ([test-report.md](test-report.md)): every test suite, scenario, date, browser, pass or fail, bug link.
- Screenshots and short screen recordings for every scenario, in docs/evidence/.
- The automated test output.

## MVP

The minimum playable game is one character fighting 10 waves with a working shop, at least one of each original feature, and one boss. Everything else is built only after this works end to end.

### MVP features

- Hero movement, 3 weapons with auto-fire, HP and death.

- 3 enemy types with scaling, 10 waves with a timer.

- Coins, a shop with buy, sell and reroll, 10 items.

- 3 shrine types, 4 contracts, explosive barrels and lava pools.

- Warden mini-boss on wave 10 as the end of the MVP run.

- Main menu, HUD, shop screen, results screen.

### MVP requirements

- Runs in current Chrome and Firefox at 1280×720 or larger, at about 60 FPS.

- Loads in under 5 seconds on a normal connection.

- No crash or soft-lock in a full 10-wave run.

- All balance numbers are read from JSON files.

### After the MVP, in order of priority

1.  All 15 waves, Pit Maw final boss, all enemy types.

2.  Full shrine, contract and hazard lists, spike traps.

3.  Three characters, the lock button, saving and records.

4.  Sound and music, effects polish.

5.  Weapon merging (stretch goal).

## Risk analysis

The biggest risk is time: about four and a half weeks for four students alongside other courses. The plan answers it by building the MVP first and cutting from the priority list above if needed.

| Risk                                   | Impact                          | Plan                                                                                               |
|----------------------------------------|---------------------------------|----------------------------------------------------------------------------------------------------|
| Not enough time                        | Unfinished features             | MVP first; cut items from the end of the post-MVP list; content freeze on Dec 8                    |
| Power outages and air raid alerts      | Lost work days, missed meetings | Commit and push often; the game runs offline on a local server; async work through Issues and chat |
| A team member is unavailable           | Their feature stalls            | Every feature has a reviewer who knows the code and can take over                                  |
| Merge conflicts between Sasha and Vlad | Broken builds, lost time        | Separate folders per system, small pull requests, event bus instead of direct calls                |
| Low performance with many enemies      | Lag on later waves              | Object pooling, cap of 150 active enemies, test T13 every week                                     |
| Bad balance (too easy or too hard)     | Boring or frustrating runs      | Numbers in JSON; weekly playtest; Yulia tunes after each test report                               |
| Phaser learning curve                  | Slow start                      | Start from official examples; Sasha sets up the base scenes first                                  |
| Asset license problems                 | Assets cannot be used           | Only CC0 or free-to-use packs; license list in /assets                                             |

## Target dates

Development runs from Nov 10 to Dec 11, 2026: the MVP is playable by Dec 4, content is frozen on Dec 8, and the last days go to testing and the presentation.

*(diagram omitted: development plan · 6 phases, 3 milestones, see the .docx)*

development plan · 6 phases, 3 milestones

The presentation slot must be booked in the course's sign-up file by Tuesday, Dec 8, for a Wednesday or Thursday slot that week.

| Phase                     | Main results                                                                                 | Owners                   |
|---------------------------|----------------------------------------------------------------------------------------------|--------------------------|
| Concept and setup         | Genre and features chosen, GDD draft, GitHub repo, Phaser project skeleton, JSON data format | Yulia, Sasha, Vlad       |
| Core gameplay             | Hero movement, auto-fire weapons, 3 enemy types, wave timer, scaling                         | Sasha, Yulia             |
| Shop and systems          | Money, shop, items, stat modifiers, HUD, shrines, contracts                                  | Vlad, Sasha, Yulia       |
| Hazards, bosses, saving   | Barrels, lava, spikes, Warden, Pit Maw, saving, first logic tests                            | Sasha, Vlad, Yaryk       |
| Polish and bug fixes      | Balance pass, sound, effects, all bugs from test reports                                     | Whole team               |
| Final tests, presentation | Full test run with evidence, final GDD, presentation rehearsal                               | Yaryk, Yulia, whole team |

## References

- [Vampire Survivors](https://store.steampowered.com/app/1794680/Vampire_Survivors/) - main genre reference: the game that made the survivors-like genre popular.

- [Phaser](https://phaser.io/) - game framework and its documentation and examples.

- [Kenney assets](https://kenney.nl/assets) and [itch.io free game assets](https://itch.io/game-assets/free) - free sprites and sounds.

- Jesse Schell, *The Art of Game Design* - design reference recommended in the course.

- [GDD template](https://docs.google.com/document/d/130ayjUOcCROllGHzfXQ1EqYsG3sUaNU1QBVz25lJgYM/edit) - structure of this document, from the course materials.
