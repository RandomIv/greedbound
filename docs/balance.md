# Balance notes

Why the numbers in `src/data/` are what they are. The GDD says what the rules are; this file explains the values behind them, so anyone tuning the game knows what a change will do. Every number here comes from the JSON files and the formulas in `src/logic/scaling.ts` and `src/logic/shop.ts`.

Distances are world pixels (the camera zoom is 3, so 1 px in the world is 3 px on screen). Times are seconds unless marked ms.

## Waves and scaling

A run is 15 waves; waves 5, 10 and 15 are guardian fights. Regular waves grow in three ways at once: they get longer, more enemies come, and each enemy is tougher.

```
Wave length(n)      = min(60, 20 + 3 * (n - 1)) seconds
Enemies per wave(n) = round(15 * 1.12^(n - 1))
HP(n)               = HP_base * (1 + 0.25 * (n - 1))
Damage(n)           = Damage_base * (1 + 0.12 * (n - 1))
Elite chance(n)     = 0 before wave 6, then 5% + 1% per wave
```

Enemies are spread evenly over the wave, and the last 2 s are quiet, so the field thins out before the shop.

| Wave | Layer   | Length   | Enemies | One every | HP ×  | Damage × | Elites | Hazard          |
|------|---------|----------|---------|-----------|-------|----------|--------|-----------------|
| 1    | Dirt    | 20 s     | 15      | 1.20 s    | ×1.00 | ×1.00    | 0%     | 3 barrels       |
| 2    | Dirt    | 23 s     | 17      | 1.24 s    | ×1.25 | ×1.12    | 0%     | 3 barrels       |
| 3    | Dirt    | 26 s     | 19      | 1.26 s    | ×1.50 | ×1.24    | 0%     | 4 barrels       |
| 4    | Dirt    | 29 s     | 21      | 1.29 s    | ×1.75 | ×1.36    | 0%     | 4 barrels       |
| 5    | Dirt    | Sentinel | -       | -         | -     | -        | -      | 5 barrels       |
| 6    | Caves   | 35 s     | 26      | 1.27 s    | ×2.25 | ×1.60    | 5%     | 3 trap groups   |
| 7    | Caves   | 38 s     | 30      | 1.20 s    | ×2.50 | ×1.72    | 6%     | 4 trap groups   |
| 8    | Caves   | 41 s     | 33      | 1.18 s    | ×2.75 | ×1.84    | 7%     | 5 trap groups   |
| 9    | Caves   | 44 s     | 37      | 1.14 s    | ×3.00 | ×1.96    | 8%     | 6 trap groups   |
| 10   | Caves   | Warden   | -       | -         | -     | -        | -      | 7 trap groups   |
| 11   | Volcano | 50 s     | 47      | 1.02 s    | ×3.50 | ×2.20    | 10%    | up to 1 pool    |
| 12   | Volcano | 53 s     | 52      | 0.98 s    | ×3.75 | ×2.32    | 11%    | up to 2 pools   |
| 13   | Volcano | 56 s     | 58      | 0.93 s    | ×4.00 | ×2.44    | 12%    | up to 3 pools   |
| 14   | Volcano | 59 s     | 65      | 0.88 s    | ×4.25 | ×2.56    | 13%    | up to 4 pools   |
| 15   | Volcano | Pit Maw  | -       | -         | -     | -        | -      | up to 4 pools   |

Why these curves:

- **HP grows faster than damage** (+25% against +12% per wave). The player's damage grows through the shop, so enemies need more HP to keep up; damage grows slower because the hero's HP grows slower than his damage.
- **The spawn rate stays almost flat** (about one enemy a second) until the volcano. Waves get harder through tougher enemies and new types, not through a flood. The volcano speeds up to one every 0.88 s for the final push.
- **Wave length is capped at 60 s**, so a run stays at 15 to 20 minutes with the shop visits.
- **Elites start on wave 6,** the first wave of the caves, so each layer brings something new: the dirt teaches the basics, the caves add elites, the volcano adds lava and the most enemies.
- **At most 150 enemies at once.** Wave 14 sends 65, so the cap only matters with the Horde contract or when the player kills slowly.

## Enemies and elites

| Enemy    | HP  | Damage | Speed | First wave | Weight | Coins | HP on wave 5 / 9 / 14 |
|----------|-----|--------|-------|------------|--------|-------|-----------------------|
| Crawler  | 24  | 4      | 30    | 1          | 5      | 1     | 48 / 72 / 102         |
| Bat      | 8   | 3      | 60    | 3          | 3      | 1     | 16 / 24 / 34          |
| Spitter  | 32  | 3 (5 per glob) | 26 | 5      | 2      | 2     | 64 / 96 / 136         |
| Brute    | 80  | 6      | 22    | 7          | 1.5    | 4     | 160 / 240 / 340       |
| Splitter | 48  | 4      | 26    | 9          | 1.5    | 3     | 96 / 144 / 204        |

- **Weights** decide how often each unlocked type is picked. The Crawler has the highest weight, so the old, easy enemies stay the bulk of every wave and new types feel special.
- **Coins follow the threat:** an enemy that takes longer to kill pays more. A Bat pays only 1: it is fast but has the least HP.
- **The Bat is the fastest enemy (60) but the hero is faster still (85).** Nothing in the game can outrun the hero, so dying is always a positioning mistake, never a speed check.
- **Spitters keep 105 to 150 px away** and shoot from up to 220 px, well outside the Brawler's shotgun range, so the Brawler has to walk in.
- **Brutes** wind up for 0.8 s before a charge. That is long enough to step aside once you have seen it a few times.
- **Splitters** pay 3 coins, plus 1 for each of the two Crawlers they split into.
- **Elites** have ×3 HP, ×1.5 size and pay 10 coins, and they are pushed back only half as far. One elite is worth about ten regular enemies in coins, which makes the Elite Hunt contract attractive.

## Guardians

Guardians do not scale with the wave: their HP is fixed, so the fight is a check of the build the player has bought by then.

| Guardian | Wave | HP   | Coins | Helpers at once |
|----------|------|------|-------|-----------------|
| Sentinel | 5    | 500  | 15    | 7               |
| Warden   | 10   | 800  | 20    | 7               |
| Pit Maw  | 15   | 1200 | 30    | 7               |

- **HP:** about 30 s of steady fire with a build that is on track for that wave. The Sentinel at 500 HP takes a starting pistol about 30 s (8 damage every 0.48 s, about 17 per second), so a player who skipped the shop still wins, just slowly.
- **Damage:** the big guardian attacks deal 10 to 12, about a third of the starting 30 HP. Two mistakes hurt, three end the run, so the player has to learn the red warnings.
- **Warnings are long:** the Sentinel's slam winds up for 0.65 s, the Warden's bash for 0.6 s, the Pit Maw's bite for 0.8 s. Every big attack can be dodged on reaction.
- **The Pit Maw changes phase at 66% and 33% HP.** In the last phase its pause between attacks drops from 2 s to 1.3 s and it summons elites, so the end of the run feels like a climax.
- **Helpers:** small enemies keep coming during guardian fights (one every 3.2 s, at most 7), so coins keep dropping and the hero cannot stand still.

## Heroes and weapons

All heroes start with 30 HP, speed 85 and a pickup radius of 48.

| Hero         | Weapon  | Damage per shot | Cooldown | Damage per second | Range |
|--------------|---------|-----------------|----------|-------------------|-------|
| Mercenary    | Pistol  | 8 (8.4 with his +5%) | 0.48 s | about 17      | 190   |
| Brawler      | Shotgun | 5 × 4 = 20      | 0.72 s   | about 28 if all pellets hit | 84 (105 − 20%) |
| Sharpshooter | Rifle   | 20              | 0.84 s   | about 24, ×3 when it pierces 3 | about 390 (310 + 25%) |

- **Each weapon wins in its own situation.** The pistol is steady at any distance, the shotgun is the strongest up close and pushes enemies away, the rifle is the best against lines of enemies and from far away.
- **The heroes' bonuses fit their weapons:** the Brawler gets armor and HP because his gun makes him stand close; the Sharpshooter gets range and crit but less HP because he should never be close.
- **The Brawler's −20% range** is the price for the highest damage per second.
- **A second and third weapon** cost 15, 30 or 35 coins on wave 1 and double the damage per second at once, so buying a weapon is the strongest early choice, and 3 slots keep it from snowballing.

## Hazards

Hazards hit enemies harder than the hero, so using them is worth the risk.

| Hazard        | To enemies   | To the hero  | Count                         | Timing |
|---------------|--------------|--------------|-------------------------------|--------|
| Powder barrel | 40           | 15           | 3 on wave 1 to 6 at most      | 1.6 s fuse after the first hit |
| Spike trap    | 12           | 12           | 3 groups on wave 6, +1 per wave (8 at most) | down 3 s, click 0.4 s, up 1 s |
| Lava pool     | 10 per second | 10 per second | up to 1 on wave 11, +1 per wave (4 at most) | glows 1.5 s, burns 8 s |

- **A barrel deals 40,** enough to kill any enemy on the dirt layer in one blast. The hero takes 15, half his starting HP, so standing next to one is a real mistake.
- **Spikes treat everyone the same,** because the player can always see and hear them coming.
- **Lava opens near the hero 60% of the time,** so he has to keep moving in the volcano.

## Shop and items

```
Price(wave)   = round(base price * (1 + 0.1 * (wave - 1)))
Reroll        = 2 + 1 per wave + 1 for each reroll already made in this shop
Sell a weapon = half of its price on this wave
```

| Base price | Wave 1 | Wave 5 | Wave 10 | Wave 14 |
|------------|--------|--------|---------|---------|
| 10         | 10     | 14     | 19      | 23      |
| 15         | 15     | 21     | 29      | 35      |
| 30         | 30     | 42     | 57      | 69      |
| 45         | 45     | 63     | 86      | 103     |
| 80         | 80     | 112    | 152     | 184     |

- **Prices grow +10% per wave** while coins per wave grow faster (more and tougher enemies), so the player can afford more over time, but items bought early are cheaper: spending early pays off.
- **Rerolls get more expensive in the same shop,** so hunting for one item has a cost.
- **Rarity chances** move in a straight line from wave 1 to wave 14:

| Rarity    | Wave 1 | Wave 5 | Wave 10 | Wave 14 | Items | Prices    |
|-----------|--------|--------|---------|---------|-------|-----------|
| Common    | 85%    | 71%    | 54%     | 40%     | 9     | 10 to 14  |
| Uncommon  | 15%    | 21%    | 29%     | 35%     | 7     | 20 to 28  |
| Rare      | 0%     | 6%     | 14%     | 20%     | 4     | 45 to 50  |
| Legendary | 0%     | 2%     | 4%      | 5%      | 3     | 70 to 85  |

- **Luck** moves chance from Common to the other rarities (60% of it to Uncommon, 30% to Rare, 10% to Legendary).
- **Items with a drawback** (Iron Plate: +3 armor, −4 speed; Berserker Mask: +25% damage, −5 max HP; Split Barrel: +1 bullet, −10% damage) are cheaper than a clean item of the same strength, so the choice is not obvious.
- **Greed items** (Fat Purse, Crown of Greed) pay off only if bought early. They fit the game's theme: the greedier build is the stronger one.

## Contracts

Each contract trades a penalty for one wave against a reward. The rule of thumb: the penalty should cost about as much as the reward is worth.

| Contract     | Penalty                 | Reward                          | Why it is fair |
|--------------|-------------------------|---------------------------------|----------------|
| Bloodlust    | enemies 30% faster      | coins ×2                        | Still slower than the hero; the biggest payout for the most common risk |
| Darkness     | small light circle      | coins ×1.5                      | Enemies are the same, the player just sees less |
| Iron Will    | no healing              | next shop 25% cheaper           | Hurts only builds with regen or heal on kill |
| Horde        | 50% more enemies        | coins ×1.3 and a free reroll    | More enemies already mean more coins, so the multiplier is small |
| Glass Cannon | take 50% more damage    | deal 30% more damage            | Faster kills make up for part of the risk |
| Overtime     | wave 15 s longer        | a guaranteed Rare offer         | More time also means more coins |
| Volatile     | twice as many hazards   | coins ×1.5                      | Hazards hit enemies too, so a careful player profits twice |
| Elite Hunt   | 2 extra elites          | every elite drops a chest       | Each elite also pays 10 coins |
| Silence      | no shrines              | 5 shop offers instead of 4      | A small penalty for a small reward |
| Tax          | lose 20% of your coins  | a free Common or Uncommon item  | Worth it when you have few coins, a loss when you have many |

- Contracts are offered before regular waves from wave 2, never before a guardian, so a guardian fight is always a clean check of the build.
- The two offers are always different, and the contract signed on the last wave is not offered again, so the player sees variety.

## Shrines and chests

| Shrine   | Effect                                  | Duration   |
|----------|-----------------------------------------|------------|
| Magnet   | all coins fly to the hero; pickup ×4    | 5 s        |
| Aegis    | blocks the next 3 hits                  | up to 10 s |
| Piercing | +3 enemies per projectile               | 8 s        |

- **A shrine check every 12 s with a 60% chance** means about 2 to 3 shrines in a 50 s wave: often enough to matter, rare enough to be worth a detour.
- **Shrines appear at least 71 px from the hero** and glow for 10 s, so reaching one always means leaving a safe spot.
- **Only three shrines.** Fury (+100% attack speed), Chrono (enemies at half speed) and Gold Rush (double coins) were cut: they were stronger than any item and made the shop pointless for their duration.
- **Chests:** an elite drops one with a 35% chance. A chest gives a free item rolled with extra luck and 6 coins, so killing elites pays more than their 10 coins alone.
