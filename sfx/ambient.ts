// Background loops: one for each layer of the Pit, one calm one for the shop and menus.
// LOOP seconds long; slow wobbles use whole cycles per loop and the end is faded into
// the start, so they loop without a seam.
import { RATE, echo, loopify, lowpass, mix, noise, normalize, note, random, reseed, silence, tone } from './lib.ts';
import type { Sound } from './lib.ts';

const LOOP = 24;
const FADE = 2;
const LEN = LOOP + FADE;

/** a slow sine 0..1 that does `cycles` full turns over the loop */
function lfo(t: number, cycles: number, phase = 0): number {
  return 0.5 + 0.5 * Math.sin((t / LOOP) * cycles * Math.PI * 2 + phase);
}

/** a low hum of a few sines that beat against each other */
function drone(freqs: number[], vol: number): Sound {
  const out = silence(LEN);
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    let x = 0;
    freqs.forEach((f, k) => (x += Math.sin(t * f * Math.PI * 2) * (0.6 + 0.4 * lfo(t, 2 + k, k))));
    out[i] = (x / freqs.length) * vol;
  }
  return out;
}

/** wind: hiss through a filter that opens and closes slowly */
function wind(lo: number, hi: number, vol: number, cycles: number): Sound {
  const out = silence(LEN);
  let y = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    const fc = lo + (hi - lo) * lfo(t, cycles);
    y += (1 - Math.exp((-2 * Math.PI * fc) / RATE)) * (random() * 2 - 1 - y);
    out[i] = y * vol * (0.4 + 0.6 * lfo(t, cycles + 1, 1));
  }
  return out;
}

/** short sounds scattered at random times */
function scatter(count: number, make: () => Sound): Sound {
  const parts: Array<[number, Sound]> = [[0, silence(LEN)]];
  for (let i = 0; i < count; i++) parts.push([random() * (LEN - 1.5), make()]);
  return mix(...parts).slice(0, Math.round(LEN * RATE));
}

function finish(s: Sound): Sound {
  return normalize(loopify(s.slice(0, Math.round(LEN * RATE)), FADE), 0.6);
}

export const AMBIENT: Record<string, () => Sound> = {
  // the dirt: a soft low wind over the pit, pebbles falling, a low hum.
  // The wind is filtered twice and kept quiet, so it reads as air, not as hiss.
  'amb-dirt': () => {
    reseed(101);
    return finish(
      mix(
        lowpass(wind(120, 420, 0.45, 3), 500),
        drone([55, 55.4, 82.5, 110], 0.35),
        scatter(10, () => noise({ dur: 0.05, lp: 2500, vol: 0.25 * random() + 0.1, decay: 60 })),
      ),
    );
  },
  // the caves: water dripping with an echo, cold air, a deeper hum
  'amb-caves': () => {
    reseed(202);
    const drip = () => tone({ dur: 0.08, freq: 900 + random() * 700, to: 500, vol: 0.35, decay: 40 });
    return finish(
      mix(
        wind(120, 350, 0.6, 2),
        drone([49, 49.3, 73.5, 98], 0.3),
        echo(scatter(14, drip), 0.27, 0.55, 0.6, 0).slice(0, Math.round(LEN * RATE)),
      ),
    );
  },
  // the volcano: rumble, crackling, lava bubbles, something big breathing underneath
  'amb-volcano': () => {
    reseed(303);
    const bubble = () => tone({ dur: 0.12, freq: 120 + random() * 80, to: 320, vol: 0.3, decay: 18 });
    const crackle = () => noise({ dur: 0.02, hp: 1500, vol: 0.3 * random() + 0.1, decay: 120 });
    const rumble = noise({ dur: LEN, brown: true, lp: 220, vol: 1.2 });
    const breath = silence(LEN).map((_, i) => Math.sin((i / RATE) * 36.7 * Math.PI * 2) * 0.35 * lfo(i / RATE, 4) ** 3);
    return finish(mix(rumble, breath, drone([41, 61.5], 0.25), scatter(60, crackle), scatter(12, bubble)));
  },
  // the shop and the menus: a calm pad and slow plucked notes
  'amb-shop': () => {
    reseed(404);
    const scale = ['A3', 'C4', 'D4', 'E4', 'G4', 'A4', 'C5'].map(note);
    const pluck = (f: number) => mix(tone({ dur: 1.2, freq: f, type: 'tri', vol: 0.35, decay: 4 }), tone({ dur: 0.8, freq: f * 2, vol: 0.08, decay: 6 }));
    const parts: Array<[number, Sound]> = [];
    const step = LOOP / 32;
    for (let i = 0; i < 32; i++) if (random() < 0.6) parts.push([i * step, pluck(scale[Math.floor(random() * scale.length)])]);
    const pad = mix(
      ...[note('A2'), note('E3'), note('C3')].map((f, k) =>
        silence(LEN).map((_, i) => Math.sin((i / RATE) * f * Math.PI * 2) * 0.12 * (0.5 + 0.5 * lfo(i / RATE, 3 + k, k))),
      ),
    );
    return finish(mix(lowpass(pad, 900), echo(mix([0, silence(LEN)], ...parts), 0.31, 0.45, 0.45, 0)));
  },
};
