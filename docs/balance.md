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

