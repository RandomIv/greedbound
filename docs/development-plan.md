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

