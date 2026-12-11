# Development plan

How the team planned Greedbound, who owned what, and how the work actually went. The game design itself is in [GDD.md](GDD.md).

## Team and responsibilities

| Member | Role                           | Owns                                                                                  |
|--------|--------------------------------|---------------------------------------------------------------------------------------|
| Sasha  | Core developer, tech lead      | Architecture, hero, weapons, enemies, waves, guardians, hazards, all sprites, story   |
| Vlad   | Systems and UI developer       | Stat modifiers, shop, items, contracts, shrines, chests, all screens, saving, sound, lighting |
| Yulia  | Game designer, project manager | GDD, this plan, balance notes, changelog, presentation                                |
| Yaryk  | QA engineer                    | Automated tests, manual scenarios, bug reports, test evidence                         |

Rules of work:

- Every feature has one owner, and Yaryk tests it.
- Sasha's and Vlad's code meet in a few agreed places only: the stat function, the event bus and the contract values. This lets the two developers work in parallel.
- Balance numbers live in JSON files, so the game can be tuned without touching code.
- Bugs go to GitHub Issues with steps, expected and actual result, and a screenshot.

## Phases

The work follows the four course labs: design, game engine, content and game mechanics.

| Phase | What it delivers                                                                    | Owners             |
|-------|-------------------------------------------------------------------------------------|--------------------|
| 1. Concept and design   | Genre, three original features, first GDD, roles, risks            | Yulia, whole team  |
| 2. Prototypes and art   | Sprite style, layers, enemies, guardians, a playable loop          | Sasha              |
| 3. Core game            | Final code layout, waves, combat, guardians, hazards in the repository | Sasha          |
| 4. Systems and screens  | Stat modifiers, shop, contracts, shrines, chests, saving, all screens | Vlad            |
| 5. Atmosphere           | Sound, music and lighting                                          | Vlad               |
| 6. Testing and fixes    | Automated tests, manual scenarios, bug reports, fixes              | Yaryk, Sasha, Vlad |
| 7. Documents and presentation | Final GDD, plan, balance notes, slides, recorded talk        | Yulia, whole team  |

## Milestones

| Milestone              | Done when                                                                   |
|------------------------|-----------------------------------------------------------------------------|
| Design approved        | The GDD lists every feature with an owner, and the team agrees on scope      |
| Playable loop          | One hero fights waves, a guardian falls and the hero drops to the next layer |
| Feature complete       | All 15 waves, 3 heroes, shop, 10 contracts, 3 shrines, 3 hazards, 3 guardians, saving and all screens work together |
| Tested                 | Automated tests pass, all manual scenarios are run, every bug found is fixed |
| Submitted              | Final GDD in the repository, presentation recorded and sent with the repository link |

## Timeline

| Date (2026)   | What happened |
|---------------|---------------|
| October       | Topic and first idea handed in with the team list (first attestation) |
| Nov 8         | First GDD written with genre, three original features, roles and risks |
| Nov 9 to 16   | Project setup (Vite, TypeScript, Phaser), sprite builder and all 22 pixel-art sheets; name Greedbound chosen and story updated in GDD |
| Nov 16 to 24  | Boot/menu/gallery scenes, Event Bus, JSON data, pure logic, combat, hazards, 3 guardians and debug keys |
| Nov 25 to Dec 2 | Stat modifiers, shop, contracts, shrines, chests, saving, UI screens, lighting and audio synthesis |
| Dec 2 to 8    | Sound integration, boss music, 3-slot limit, Vitest/fast-check/Playwright setup, unit/system/data/prop/E2E tests |
| Dec 9 to 10   | Manual playtest T01 to T13 with evidence screenshots; all gameplay bugs fixed |
| Dec 10 to 13  | Final GDD, development plan, balance notes, changelog, README and presentation script |

How the work was organized:

- **Prototypes first.** Sasha built the game as prototypes (0.1 to 0.4) and then moved the clean version into the repository, so the repository history starts from a working game.
- **Parallel work.** Vlad built his systems on top of the finished core, through the agreed stat function and events, without waiting for anything else.
- **Testing the whole game.** Yaryk tested the complete game: every system together, not each feature on its own.

