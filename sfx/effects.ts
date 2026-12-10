// Short sound effects. Each one is a recipe for the synth in lib.ts.
import { arp, crush, echo, lowpass, mix, noise, tone } from './lib.ts';
import type { Sound } from './lib.ts';

const blip = (f: number, dur = 0.05, type: 'sine' | 'square' | 'tri' = 'square', vol = 0.3) =>
  tone({ dur, freq: f, type, vol, decay: 30 });

export const EFFECTS: Record<string, () => Sound> = {
  // ---------- hero guns (named after the bullet sprite) ----------
  'shot-bullet': () =>
    crush(mix(noise({ dur: 0.09, lp: 6000, lpTo: 1500, decay: 40, vol: 0.6 }), tone({ dur: 0.07, freq: 520, to: 180, type: 'square', vol: 0.25, decay: 30 })), 8),
  'shot-pellet': () =>
    mix(noise({ dur: 0.22, lp: 3200, lpTo: 500, decay: 18, vol: 0.9 }), tone({ dur: 0.16, freq: 130, to: 50, vol: 0.6, decay: 20 })),
  'shot-round': () =>
    mix(
      noise({ dur: 0.16, lp: 9000, lpTo: 1200, decay: 26, vol: 0.7 }),
      tone({ dur: 0.1, freq: 950, to: 150, type: 'saw', vol: 0.25, decay: 25 }),
      tone({ dur: 0.25, freq: 90, to: 45, vol: 0.4, decay: 12 }),
    ),

  // ---------- hits and deaths ----------
  hit: () => crush(tone({ dur: 0.05, freq: 320, to: 120, type: 'square', vol: 0.35, decay: 40 }), 6),
  crit: () => mix(tone({ dur: 0.07, freq: 900, to: 420, type: 'square', vol: 0.3, decay: 35 }), [0.02, blip(1500, 0.05, 'tri', 0.25)]),
  kill: () => mix(noise({ dur: 0.14, lp: 2600, lpTo: 350, decay: 22, vol: 0.6 }), tone({ dur: 0.13, freq: 260, to: 60, type: 'tri', vol: 0.5, decay: 18 })),
  'kill-elite': () =>
    mix(
      noise({ dur: 0.25, lp: 3000, lpTo: 300, decay: 12, vol: 0.7 }),
      tone({ dur: 0.2, freq: 200, to: 50, type: 'tri', vol: 0.6, decay: 12 }),
      [0.08, echo(arp([880, 1320, 1760], 0.05, (f) => blip(f, 0.08, 'sine', 0.3)), 0.09, 0.4, 0.4, 0.3)],
    ),
  hurt: () => crush(mix(tone({ dur: 0.2, freq: 240, to: 80, type: 'square', vol: 0.45, decay: 14 }), noise({ dur: 0.1, lp: 1600, decay: 30, vol: 0.4 })), 6),
  die: () =>
    mix(
      tone({ dur: 1.1, freq: 320, to: 40, type: 'saw', vol: 0.45, decay: 2.5 }),
      noise({ dur: 0.9, brown: true, lp: 600, decay: 3, vol: 0.6 }),
      [0.3, tone({ dur: 0.8, freq: 160, to: 30, type: 'square', vol: 0.2, decay: 3 })],
    ),

  // ---------- loot ----------
  coin: () => mix(blip(1320, 0.04, 'square', 0.18), [0.04, blip(1760, 0.07, 'square', 0.18)]),
  'chest-open': () =>
    mix(
      lowFilter(tone({ dur: 0.3, freq: 140, to: 260, type: 'saw', vol: 0.4, decay: 4, vibrato: [18, 0.08] })),
      [0.25, noise({ dur: 0.05, lp: 1500, decay: 40, vol: 0.5 })],
      [0.3, echo(arp([1046, 1318, 1568, 2093], 0.06, (f) => blip(f, 0.1, 'sine', 0.3)), 0.1, 0.4, 0.4, 0.4)],
    ),

  // ---------- enemies ----------
  spawn: () => tone({ dur: 0.12, freq: 200, to: 340, type: 'tri', vol: 0.2, decay: 10 }),
  spit: () => mix(noise({ dur: 0.14, lp: 2200, decay: 20, vol: 0.4 }), tone({ dur: 0.12, freq: 620, to: 240, vol: 0.4, decay: 18 })),
  charge: () =>
    mix(lowFilter(tone({ dur: 0.6, freq: 90, to: 170, type: 'saw', vol: 0.5, attack: 0.05, decay: 1.5, vibrato: [9, 0.06] })), noise({ dur: 0.5, lp: 700, vol: 0.25, decay: 3 })),
  explode: () =>
    crush(
      mix(
        noise({ dur: 1.0, brown: true, lp: 2000, lpTo: 120, decay: 4.5, vol: 1 }),
        noise({ dur: 0.25, lp: 5000, lpTo: 800, decay: 16, vol: 0.6 }),
        tone({ dur: 0.7, freq: 75, to: 30, vol: 0.9, decay: 5 }),
      ),
      9,
    ),
  spike: () =>
    mix(noise({ dur: 0.05, hp: 3000, decay: 50, vol: 0.5 }), tone({ dur: 0.05, freq: 1900, to: 1200, type: 'square', vol: 0.15, decay: 40 }), [0.03, blip(2400, 0.03, 'tri', 0.15)]),
  'spike-click': () => mix(blip(2600, 0.02, 'tri', 0.2), [0.05, blip(2200, 0.02, 'tri', 0.2)]),
  lava: () => {
    const parts: Array<[number, Sound]> = [[0, noise({ dur: 0.7, lp: 900, vol: 0.4, attack: 0.1, decay: 3 })]];
    for (let i = 0; i < 6; i++) parts.push([i * 0.09 + 0.05, tone({ dur: 0.06, freq: 140 + i * 25, to: 320, vol: 0.25, decay: 30 })]);
    return mix(...parts);
  },

  // ---------- guardians ----------
  slam: () => mix(tone({ dur: 0.6, freq: 95, to: 32, vol: 0.9, decay: 6 }), noise({ dur: 0.45, brown: true, lp: 700, decay: 7, vol: 0.8 })),
  roar: () =>
    mix(
      lowFilter(tone({ dur: 1.3, freq: 115, to: 70, type: 'saw', vol: 0.6, attack: 0.08, decay: 1.6, vibrato: [7, 0.05] })),
      noise({ dur: 1.2, lp: 900, lpTo: 300, vol: 0.4, attack: 0.1, decay: 2 }),
    ),
  summon: () => echo(arp([620, 465, 310], 0.09, (f) => tone({ dur: 0.14, freq: f, type: 'tri', vol: 0.35, decay: 14 })), 0.12, 0.45, 0.5, 0.5),
  'guardian-die': () =>
    mix(
      noise({ dur: 1.8, brown: true, lp: 1500, lpTo: 90, decay: 2, vol: 1 }),
      tone({ dur: 1.6, freq: 220, to: 35, type: 'saw', vol: 0.35, decay: 1.5 }),
      [0.2, tone({ dur: 1.0, freq: 70, to: 30, vol: 0.8, decay: 3 })],
    ),

  // ---------- run ----------
  'wave-start': () =>
    mix(lowFilter(tone({ dur: 0.6, freq: 220, type: 'saw', vol: 0.35, attack: 0.05, decay: 3 })), lowFilter(tone({ dur: 0.6, freq: 330, type: 'saw', vol: 0.25, attack: 0.05, decay: 3 }))),
  'wave-end': () => echo(arp([660, 880, 1320], 0.1, (f) => tone({ dur: 0.25, freq: f, type: 'tri', vol: 0.35, decay: 8 })), 0.15, 0.4, 0.4, 0.6),
  fall: () => mix(noise({ dur: 1.6, brown: true, lp: 500, vol: 0.9, attack: 0.2, decay: 1.5 }), tone({ dur: 1.4, freq: 300, to: 55, type: 'tri', vol: 0.35, decay: 1 })),
  win: () =>
    mix(
      echo(arp([440, 554, 659, 880, 1108], 0.12, (f) => tone({ dur: 0.4, freq: f, type: 'tri', vol: 0.3, decay: 4 })), 0.18, 0.4, 0.4, 1),
      [0.6, tone({ dur: 2.2, freq: 110, type: 'saw', vol: 0.2, attack: 0.3, decay: 1.2 })],
      [0.6, noise({ dur: 2, brown: true, lp: 300, vol: 0.5, attack: 0.4, decay: 1.2 })],
    ),

  // ---------- shrines ----------
  'shrine-appear': () => echo(tone({ dur: 0.5, freq: 1100, to: 1700, vol: 0.25, attack: 0.1, decay: 4, vibrato: [12, 0.02] }), 0.13, 0.4, 0.5, 0.5),
  'shrine-take': () => echo(arp([660, 990, 1320, 1980], 0.05, (f) => blip(f, 0.12, 'sine', 0.35)), 0.11, 0.4, 0.4, 0.5),
  'aegis-block': () => mix(tone({ dur: 0.35, freq: 1000, type: 'tri', vol: 0.35, decay: 12 }), tone({ dur: 0.35, freq: 1510, type: 'sine', vol: 0.3, decay: 12 }), noise({ dur: 0.04, hp: 2000, vol: 0.4, decay: 50 })),

  // ---------- menus ----------
  'ui-click': () => blip(820, 0.035, 'square', 0.2),
  'ui-hover': () => blip(1250, 0.02, 'sine', 0.1),
  buy: () => mix(arp([1320, 1760, 2093], 0.045, (f) => blip(f, 0.06, 'square', 0.18)), noise({ dur: 0.08, hp: 4000, vol: 0.25, decay: 30 })),
  sell: () => arp([1760, 1320, 990], 0.05, (f) => blip(f, 0.06, 'square', 0.18)),
  reroll: () => mix(...[0, 1, 2, 3].map((i): [number, Sound] => [i * 0.05, noise({ dur: 0.04, lp: 3500, vol: 0.4, decay: 40 })]), [0.22, blip(990, 0.06, 'tri', 0.25)]),
  lock: () => mix(blip(420, 0.03, 'square', 0.25), [0.04, blip(210, 0.05, 'square', 0.25)]),
  deny: () => mix(blip(180, 0.08, 'square', 0.25), [0.1, blip(150, 0.1, 'square', 0.25)]),
  sign: () => mix(noise({ dur: 0.3, hp: 1800, lp: 6000, vol: 0.3, attack: 0.05, decay: 4 }), [0.32, tone({ dur: 0.2, freq: 130, to: 60, vol: 0.7, decay: 18 })]),
  page: () => blip(520, 0.035, 'tri', 0.15),
  pause: () => tone({ dur: 0.15, freq: 440, to: 330, type: 'tri', vol: 0.3, decay: 10 }),
};

function lowFilter(s: Sound): Sound {
  return lowpass(s, 1400);
}
