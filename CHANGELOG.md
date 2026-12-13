# Changelog

How Greedbound grew from initial setup and early prototypes to the release version.

## Release - Dec 13, 2026

The complete game as described in [docs/GDD.md](docs/GDD.md).

### Added

- **Stat modifiers:** items, shrine buffs and contracts all change hero stats the same way (add or multiply), read through one function.
- **Shop** between waves: 4 offers, prices that grow with the wave, rerolls, locking, selling weapons, rarities from Common to Legendary, 23 items and 3 weapons, up to 3 weapon slots.
- **10 wave contracts** on scrolls before regular waves from wave 2: sign one or decline.
- **Shrines:** Magnet, Aegis and Piercing appear mid-wave.
- **Loot chests** from elites, with a free item and coins.
- **Screens:** main menu with Continue and Records, hero select with cards, intro and outro pages with the guide, HUD with the contract, buffs and kills, pause with mute, results.
- **Saving:** the run at the start of every shop, records and the sound setting, in the browser.
- **Lighting:** the pit is dark; light comes from the hero, shrines, lava and explosions; Darkness leaves only a small circle.
- **Sound and music,** all synthesized in code: effects, a loop for each layer, a calm loop for menus and the shop, guardian music and a heavier track for the Pit Maw.
- **Weapons aim at a guardian first** when the hero is close to it.
- **Tests:** unit, data, property-based, system and browser tests, 13 manual scenarios with evidence.

### Changed

- The hero can carry 3 weapons (was 6).
- The first layer's background wind is softer.
- The skip-wave key N works only in the dev build.

### Fixed

- Enemies no longer appear in the last 2 seconds of a wave.
- A greedy coin now counts twice under coin contracts.
- Locked shop offers get the new wave's price and are no longer lost after Silence.
- The Volatile scroll now says "twice as many hazards".

## 0.4 - Nov 24, 2026

- The game is called **Greedbound**.
- The code is structured around JSON balance data, pure logic modules, dedicated systems, and a typed event bus.
- **Story text:** intro and outro, shop guide lines, pre-guardian lines, and guardian dialogue.
- **Sprites** for the guide stages, shrines, buff icons, and loot chests.

## 0.3 - Nov 23, 2026

- **Three heroes:** Mercenary with a pistol, Brawler with a shotgun, Sharpshooter with a scoped rifle.
- **Hazards:** powder barrels in the dirt, spike traps in the caves, and lava pools in the volcano affecting both enemies and the hero.
- **Guardians and boss patterns:** Sentinel (wave 5), Warden (wave 10), and Pit Maw (wave 15) with multi-phase attacks.
- **Wave progression** with elites introduced from wave 6 and object pooling for entities and projectiles.

## 0.2 - Nov 21, 2026

- **Three layers:** dirt, caves and volcano, each with its own floor and decorations.
- **Seal progression** across layers and stages as guardians are defeated across a 15-wave run.
- **Enemies:** Crawler, Bat, Spitter, Brute, and Splitter.

## 0.1 - Nov 16, 2026

- Initial 32×32 pixel art definitions and sprite sheet generation pipeline.
- Early hero and enemy sprite experiments at 32×32 after testing 64×64 sizing.
